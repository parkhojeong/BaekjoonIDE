// Headless Chromium with the extension loaded, driven over the DevTools protocol (a
// WebSocket). Every request is answered by respond(url): only the fake BOJ pages exist, so
// nothing leaves the machine.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { sleep } from './common.mjs';

// CHROME_PATH, or a Chromium installed with `npx playwright install chromium` (branded
// Chrome cannot load unpacked extensions).
function findChromium() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const binaries = ['chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-win/chrome.exe'];
  for (const cache of [
    join(homedir(), 'Library/Caches/ms-playwright'),
    join(homedir(), '.cache/ms-playwright'),
    join(homedir(), 'AppData/Local/ms-playwright'),
  ]) {
    if (!existsSync(cache)) continue;
    for (const dir of readdirSync(cache)
      .filter((d) => /^chromium-\d+$/.test(d))
      .sort()
      .reverse()) {
      const found = binaries.map((b) => join(cache, dir, b)).find(existsSync);
      if (found) return found;
    }
  }
  throw new Error('Chromium was not found. Set CHROME_PATH or install it with `npx playwright install chromium`.');
}

// respond(url) -> the page's HTML, null (404) or undefined (the request fails).
export async function startBrowser({ extension, respond }) {
  const profile = mkdtempSync(join(tmpdir(), 'boj-extension-test-'));
  const chrome = spawn(
    findChromium(),
    [
      '--headless=new',
      `--user-data-dir=${profile}`,
      '--remote-debugging-port=0',
      `--load-extension=${extension}`,
      `--disable-extensions-except=${extension}`,
      '--no-first-run',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  const close = () => {
    chrome.kill();
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {}
  };

  let port;
  let target;
  // Every debuggable target: pages, the extension's service worker and offscreen document.
  const targets = async () => (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  for (let i = 0; i < 100 && !target; i++) {
    await sleep(200);
    try {
      port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0];
      target = (await targets()).find((t) => t.type === 'page');
    } catch {}
  }
  if (!target) {
    close();
    throw new Error('The browser did not start.');
  }

  let ws;
  let seq = 0;
  const waiting = new Map();
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      waiting.set(++seq, resolve);
      ws.send(JSON.stringify({ id: seq, method, params }));
    });
  const onMessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      waiting.get(m.id)?.(m);
      waiting.delete(m.id);
    } else if (m.method === 'Fetch.requestPaused') {
      const { requestId, request } = m.params;
      const body = /(^|\.)acmicpc\.net$/.test(new URL(request.url).hostname) ? respond(request.url) : undefined;
      if (body === undefined) send('Fetch.failRequest', { requestId, errorReason: 'Failed' });
      else {
        send('Fetch.fulfillRequest', {
          requestId,
          responseCode: body ? 200 : 404,
          responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }],
          body: Buffer.from(body ?? 'not found').toString('base64'),
        });
      }
    }
  };
  // Drive this page from now on.
  async function connect(url) {
    ws = new WebSocket(url);
    await new Promise((resolve) => {
      ws.onopen = resolve;
    });
    ws.onmessage = onMessage;
    await send('Fetch.enable', { patterns: [{ urlPattern: 'http*://*' }] });
    await send('Runtime.enable');
    await send('Page.enable');
  }
  await connect(target.webSocketDebuggerUrl);

  // The value of a JavaScript expression in the page (awaited).
  async function evaluate(expression) {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails)
      throw new Error(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text);
    return r.result.result.value;
  }
  // Whether the expression turns true within ms.
  async function until(expression, ms) {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await evaluate(expression)) return true;
    return false;
  }

  // The value of an expression in another target, e.g. an extension page in an iframe (its
  // own process, so the page's evaluate cannot reach it): the first whose URL contains
  // urlPart. Throws if there is none.
  async function evaluateIn(urlPart, expression) {
    const t = (await targets()).find((x) => x.url.includes(urlPart));
    if (!t) throw new Error(`no target with ${urlPart} in its URL`);
    const other = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      other.onopen = resolve;
      other.onerror = reject;
    });
    try {
      const reply = new Promise((resolve) => {
        other.onmessage = ({ data }) => resolve(JSON.parse(data));
      });
      other.send(
        JSON.stringify({
          id: 1,
          method: 'Runtime.evaluate',
          params: { expression, awaitPromise: true, returnByValue: true },
        }),
      );
      const r = await reply;
      if (r.result?.exceptionDetails)
        throw new Error(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text);
      return r.result?.result?.value;
    } finally {
      other.close();
    }
  }

  return {
    send,
    evaluate,
    evaluateIn,
    until,
    targets,
    close,
    async closeAllWindows() {
      for (const t of (await targets()).filter((x) => x.type === 'page'))
        await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`);
    },
    // A new window, driven from now on.
    async newWindow() {
      const page = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
      await connect(page.webSocketDebuggerUrl);
    },
    // SHOT_DIR=<folder>: save a picture of the page as <name>.png (for looking at the layout).
    async shot(name) {
      if (!process.env.SHOT_DIR) return;
      await send('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 800,
        deviceScaleFactor: 2,
        mobile: false,
      });
      await sleep(500);
      const {
        result: { data },
      } = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(process.env.SHOT_DIR, `${name}.png`), Buffer.from(data, 'base64'));
      await send('Emulation.clearDeviceMetricsOverride');
    },
  };
}
