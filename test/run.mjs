// End-to-end tests for Run: loads the extension in headless Chromium,
// serves fake BOJ pages (nothing reaches acmicpc.net) and runs every solution under
// test/cases/ through the Run button, as a user would.
//
//   node test/run.mjs [filter]      filter: part of "case/file", e.g. "bfs" or "Main.java"
//                                   ("completion": what code completion offers,
//                                    "editor": the completion list in the editor)
//
// A case is a folder:
//   1.in, 1.out, 2.in, ...   the problem's examples
//   Main.java, main.py, main.cpp, main.c   solutions; each must get every example right
//   expect.txt               optional: instead, the result must match this regular expression
//
// Code completion is tested the same way: test/completions.mjs lists what must be offered
// where, test/editor.mjs types into the editor and checks the list that opens.
//
// Needs Node 22+ and a Chromium that can load unpacked extensions (branded Chrome cannot):
// set CHROME_PATH, or install one with `npx playwright install chromium`.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import COMPLETIONS from './completions.mjs';
import EDITOR from './editor.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CASES = join(ROOT, 'test', 'cases');
// EXTENSION_DIR: test another copy of the extension, e.g. an unpacked store package.
const EXTENSION = process.env.EXTENSION_DIR ?? ROOT;
const LANGUAGES = { 'main.c': 'C11', 'main.cpp': 'C++17', 'main.py': 'Python 3', 'Main.java': 'Java 11', 'Main.kt': 'Kotlin (JVM)', 'pypy.py': 'PyPy3' };
const filter = process.argv[2] ?? '';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findChromium() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const binaries = ['chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome', 'chrome-win/chrome.exe'];
  for (const cache of [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright'),
    join(homedir(), 'AppData/Local/ms-playwright')]) {
    if (!existsSync(cache)) continue;
    for (const dir of readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()) {
      const found = binaries.map((b) => join(cache, dir, b)).find(existsSync);
      if (found) return found;
    }
  }
  throw new Error('Chromium was not found. Set CHROME_PATH or install it with `npx playwright install chromium`.');
}

// ---- cases
const cases = readdirSync(CASES, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => {
  const dir = join(CASES, d.name);
  const files = readdirSync(dir);
  const read = (f) => readFileSync(join(dir, f), 'utf8');
  return {
    name: d.name,
    examples: files.filter((f) => /^\d+\.in$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b))
      .map((f) => ({ input: read(f), output: read(f.replace('.in', '.out')) })),
    expect: files.includes('expect.txt') ? new RegExp(read('expect.txt').trim()) : null,
    solutions: files.filter((f) => LANGUAGES[f] && `${d.name}/${f}`.includes(filter)).map((f) => ({ file: f, code: read(f) })),
  };
}).filter((c) => c.solutions.length);
// warm/<file>: after the first run of a language, later runs must not load its runtime again.
const warmFiles = ['main.cpp', 'main.py', 'Main.java'].filter((f) => `warm/${f}`.includes(filter));
const workbookTest = 'workbook/names'.includes(filter);
const shortcutTest = 'workbook/shortcut'.includes(filter);
const cleanupTest = 'cleanup/windows-closed'.includes(filter);
const frameTest = 'frame/editor-bar'.includes(filter);
const completions = COMPLETIONS.filter((c) => `completion/${c.name}`.includes(filter));
const editorTests = EDITOR.filter((t) => `editor/${t.name}`.includes(filter));
if (!cases.length && !completions.length && !editorTests.length && !warmFiles.length && !workbookTest && !shortcutTest && !cleanupTest && !frameTest) {
  console.error(`No test matches "${filter}".`);
  process.exit(1);
}

// ---- fake BOJ pages: /submit/<n> and /problem/<n> for the n-th case (from 1000)
const escapeHtml = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
// The submit page gets a real CodeMirror 5 editor (test/third_party/codemirror), as on BOJ.
const vendored = (file) => readFileSync(join(ROOT, 'test', 'third_party', 'codemirror', file), 'utf8').replaceAll('</script', '<\\/script');
// As on BOJ, the editor is inside the submit <form>; every submit attempt is counted (and
// stopped) so a test can tell that none of the extension's buttons sends the code.
const SUBMIT = `<!doctype html><html><head><meta charset="utf-8"><title>Submit</title><style>${vendored('codemirror.css')}</style></head><body>
<script>window.submits = 0; document.addEventListener('submit', (e) => { window.submits++; e.preventDefault(); }, true);</script>
<form id="submit_form" method="post" action="/submit/0">
<select id="language" name="language">${Object.values(LANGUAGES).map((l) => `<option>${l}</option>`).join('')}</select>
<textarea id="source" name="source"></textarea>
<button type="submit" id="submit_button">제출</button>
</form>
<script>${vendored('codemirror.js')}</script>
<script>${vendored('clike.js')}</script>
<script>CodeMirror.fromTextArea(document.getElementById('source'), { mode: 'text/x-c++src', lineNumbers: true, indentUnit: 4 });</script>
</body></html>`;
const problemPage = (c) => `<!doctype html><html><head><meta charset="utf-8"></head><body>
<span id="problem_title">${c.name}</span>
<table id="problem-info"><tr><td>2 s</td><td>128 MB</td></tr></table>
<div id="problem-body">
<section id="description" class="problem-section"><div id="problem_description"><p>${c.name}</p></div></section>
${c.examples.map((e, i) => `<pre id="sample-input-${i + 1}">${escapeHtml(e.input)}</pre><pre id="sample-output-${i + 1}">${escapeHtml(e.output)}</pre>`).join('\n')}
</div><script>var problem_lang = 0;</script></body></html>`;
// The problem the warm/ tests run.
const WARM_DIR = join(CASES, 'sort-multikey');
const WARM_CASE = {
  name: 'warm',
  examples: [1, 2].map((n) => ({
    input: readFileSync(join(WARM_DIR, `${n}.in`), 'utf8'), output: readFileSync(join(WARM_DIR, `${n}.out`), 'utf8'),
  })),
};
// A group's workbook list page, for the workbook/ test.
const GROUP_PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Group</title></head><body>
<div class="container"><div class="page-header"><h1>Test group</h1></div>
<table><tr><td><a href="/group/workbook/view/7/101">Week 1 implementation</a></td></tr>
<tr><td><a href="/group/workbook/view/7/102">Week 2 graphs</a></td></tr></table></div></body></html>`;
// A public workbook's page (the heading as BOJ writes it), for the workbook/shortcut test.
const WORKBOOK_PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Workbook: Past exams (baekjoon)</title></head><body>
<div class="container"><div class="page-header"><h1><span>Past exams</span><span class="problem-label"></span></h1></div>
<table><tr><td>13460</td><td><a href="/problem/13460">Marble Escape 2</a></td></tr></table></div></body></html>`;
const requested = []; // paths of the fake BOJ pages asked for
function page(url) {
  requested.push(new URL(url).pathname);
  if (new URL(url).pathname === '/group/workbook/7') return GROUP_PAGE;
  if (new URL(url).pathname === '/workbook/view/1152') return WORKBOOK_PAGE;
  if (new URL(url).pathname === '/workbook/top') return '<!doctype html><html><body><h1>Workbooks</h1></body></html>';
  const m = /^\/(submit|problem)\/(\d+)$/.exec(new URL(url).pathname);
  const c = m && (cases[m[2] - 1000] ?? (m[2] === '999' ? { name: 'completion', examples: [] } : m[2] === '998' ? WARM_CASE : null));
  return c ? (m[1] === 'submit' ? SUBMIT : problemPage(c)) : null;
}

// ---- browser (Chrome DevTools Protocol over a WebSocket)
const profile = mkdtempSync(join(tmpdir(), 'boj-extension-test-'));
const chrome = spawn(findChromium(), ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0',
  `--load-extension=${EXTENSION}`, `--disable-extensions-except=${EXTENSION}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const finish = (code) => {
  chrome.kill();
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  process.exit(code);
};

let target;
let port;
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
  console.error('The browser did not start.');
  finish(1);
}
let ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => { ws.onopen = resolve; });
let seq = 0;
const waiting = new Map();
const send = (method, params = {}) => new Promise((resolve) => {
  waiting.set(++seq, resolve);
  ws.send(JSON.stringify({ id: seq, method, params }));
});
const onMessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) {
    waiting.get(m.id)?.(m);
    waiting.delete(m.id);
  } else if (m.method === 'Fetch.requestPaused') {
    // Only the fake pages exist: every other request fails, so nothing leaves the machine.
    const { requestId, request } = m.params;
    const body = /(^|\.)acmicpc\.net$/.test(new URL(request.url).hostname) ? page(request.url) : undefined;
    if (body === undefined) send('Fetch.failRequest', { requestId, errorReason: 'Failed' });
    else {
      send('Fetch.fulfillRequest', { requestId, responseCode: body ? 200 : 404,
        responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }],
        body: Buffer.from(body ?? 'not found').toString('base64') });
    }
  }
};
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text);
  return r.result.result.value;
}
async function until(expression, ms) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await evaluate(expression)) return true;
  return false;
}
const enable = async () => {
  ws.onmessage = onMessage;
  await send('Fetch.enable', { patterns: [{ urlPattern: 'http*://*' }] });
  await send('Runtime.enable');
  await send('Page.enable');
};
await enable();

// ---- run
const BUTTONS = `[...document.querySelectorAll('#boj-panel-buttons button, #boj-editor-actions button, #boj-panel-code-buttons button')]`;
const RESULT = `document.querySelector('#boj-panel-result')`;
const FINISHED = `/Accepted|Wrong Answer|Runtime Error|Time Limit Exceeded|Finished|Compile Error|Syntax Error|Could not|not found|are supported|no examples to run/.test(${RESULT}.innerText)`;

async function run(solution) {
  const language = Object.values(LANGUAGES).indexOf(LANGUAGES[solution.file]);
  await evaluate(`document.querySelector('#language').selectedIndex = ${language}`);
  await evaluate(`document.querySelector('.CodeMirror').CodeMirror.setValue(${JSON.stringify(solution.code)})`);
  await evaluate(`${RESULT}.replaceChildren()`);
  await evaluate(`document.querySelector('#boj-run').click()`);
  if (!await until(FINISHED, 120000)) return '(did not finish within 2 minutes)';
  return evaluate(`${RESULT}.innerText`);
}

let failed = 0;
let total = 0;
for (const [i, c] of cases.entries()) {
  await send('Page.navigate', { url: `https://www.acmicpc.net/submit/${1000 + i}` });
  // Ready once the problem (and with it the examples) has loaded into the panel.
  if (!await until(`document.querySelector('#boj-problem-panel h2') && ${BUTTONS}.length`, 30000)) {
    console.log(`✗ ${c.name}: the extension did not appear on the submit page`);
    failed += c.solutions.length;
    total += c.solutions.length;
    continue;
  }
  for (const solution of c.solutions) {
    const started = Date.now();
    let result;
    try { result = await run(solution); } catch (e) { result = `(test error) ${e.message}`; }
    const n = c.examples.length;
    const ok = c.expect ? c.expect.test(result) : /^Accepted\b/.test(result) && (result.match(/✓/g) ?? []).length === n;
    total++;
    console.log(`${ok ? '✓' : '✗'} ${c.name}/${solution.file} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
    if (!ok) {
      failed++;
      if (c.expect) console.log(`    expected: /${c.expect.source}/`);
      console.log(result.split('\n').filter((l) => l.trim()).slice(0, 40).map((l) => `    ${l}`).join('\n'));
    }
  }
}

// ---- runtimes stay loaded: run, wait for the spares to load, run again; the second run
// must be quick and must never show the "loading" message.
if (warmFiles.length) {
  await send('Page.navigate', { url: 'https://www.acmicpc.net/submit/998' });
  await until(`document.querySelector('#boj-problem-panel h2') && ${BUTTONS}.length`, 30000);
  await sleep(500);
  await evaluate(`window.sawLoading = false; new MutationObserver(() => {
    if (/Loading the runtime/.test(${RESULT}.innerText)) window.sawLoading = ${RESULT}.innerText.slice(0, 80);
  }).observe(document.body, { childList: true, subtree: true, characterData: true })`);
  for (const file of warmFiles) {
    const solution = { file, code: readFileSync(join(WARM_DIR, file), 'utf8') };
    total++;
    const first = await run(solution);
    await sleep(8000); // spares load in the background
    await evaluate('window.sawLoading = false');
    const times = [];
    for (let i = 0; i < 2; i++) {
      const started = Date.now();
      await run(solution);
      times.push(Date.now() - started);
      await sleep(8000);
    }
    const sawLoading = await evaluate('window.sawLoading');
    const correct = (await evaluate(`${RESULT}.innerText`)).startsWith('Accepted');
    const ok = !sawLoading && correct && first.startsWith('Accepted');
    console.log(`${ok ? '✓' : '✗'} warm/${file} (rerun: ${times.map((t) => `${(t / 1000).toFixed(1)}s`).join(', ')})`);
    if (!ok) {
      failed++;
      console.log(!first.startsWith('Accepted') ? `    the first run failed: ${first.slice(0, 120)}` : correct ? `    the "Loading the runtime" message appeared on a rerun: ${sawLoading}` : '    the examples were not solved');
    }
  }
}

// ---- code completion: ask the way the editor does (features/autocomplete/list.page.js) and check the names
if (completions.length) {
  await send('Page.navigate', { url: 'https://www.acmicpc.net/submit/999' });
  await until(`${BUTTONS}.length`, 30000);
  await sleep(500);
  for (const [i, c] of completions.entries()) {
    const at = c.code.indexOf('|');
    const before = c.code.slice(0, at);
    const word = /[A-Za-z0-9_]*$/.exec(before)[0];
    const lineStart = before.lastIndexOf('\n') + 1;
    const detail = {
      id: i + 1, code: c.code.replace('|', ''), prefix: word,
      line: before.split('\n').length, col: before.length - word.length - lineStart + 1,
      member: /(?:\.|->|::)\s*$/.test(before.slice(0, before.length - word.length)),
    };
    const started = Date.now();
    await evaluate(`document.querySelector('#language').selectedIndex = ${Object.values(LANGUAGES).indexOf(c.language)}`);
    const names = await evaluate(`new Promise((resolve) => {
      const onResult = (e) => {
        if (e.detail.id !== ${detail.id}) return;
        document.removeEventListener('boj-panel-complete-result', onResult);
        resolve(e.detail.items && e.detail.items.map((item) => item.name));
      };
      document.addEventListener('boj-panel-complete-result', onResult);
      document.dispatchEvent(new CustomEvent('boj-panel-complete-request', { detail: ${JSON.stringify(detail)} }));
      setTimeout(() => resolve('(no answer within 1 minute)'), 60000);
    })`);
    const problems = [];
    if (c.expect === null) {
      if (names !== null) problems.push(`expected no completion, got: ${JSON.stringify(names).slice(0, 200)}`);
    } else if (!Array.isArray(names)) {
      problems.push(`no completion list: ${names}`);
    } else {
      for (const name of c.expect) if (!names.includes(name)) problems.push(`missing: ${name}`);
      for (const name of c.absent ?? []) if (names.includes(name)) problems.push(`must not appear: ${name}`);
      if (c.first && names[0] !== c.first) problems.push(`the first item is ${names[0]}, not ${c.first}`);
      if (problems.length) problems.push(`list: ${names.slice(0, 30).join(' ')}`);
    }
    total++;
    console.log(`${problems.length ? '✗' : '✓'} completion/${c.name} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
    if (problems.length) {
      failed++;
      console.log(problems.map((p) => `    ${p}`).join('\n'));
    }
  }
}

// ---- the completion list in the editor: real key presses, then look at the page
if (editorTests.length) {
  await send('Page.navigate', { url: 'https://www.acmicpc.net/submit/999' });
  await until(`${BUTTONS}.length`, 30000);
  await sleep(500);
  const CM = `document.querySelector('.CodeMirror').CodeMirror`;
  const LIST = `[...document.body.children].find((d) => d.style.zIndex === '10000' && d.style.display === 'block')`;
  const KEYS = { Enter: 13, Tab: 9, Escape: 27, ArrowDown: 40, ArrowUp: 38, Backspace: 8, ' ': 32, '.': 190 };
  const CODES = { ' ': 'Space', '.': 'Period' };
  const isMac = await evaluate(`/Mac|iPhone|iPad/.test(navigator.platform)`);
  const tools = {
    sleep,
    language: (name) => evaluate(`document.querySelector('#language').selectedIndex = ${Object.values(LANGUAGES).indexOf(name)}`),
    // Replace the code and put the cursor at its end.
    async code(text) {
      await evaluate(`${CM}.setValue(${JSON.stringify(text)}); ${CM}.focus(); ${CM}.setCursor(${CM}.lineCount(), 0)`);
      await sleep(100);
    },
    async type(text) {
      for (const ch of text) {
        await send('Input.insertText', { text: ch });
        await sleep(30);
      }
    },
    // key('Enter'), key(' ', { ctrl: true }), key('.', { mod: true }) (mod: ⌘ on a Mac, Ctrl elsewhere)
    async key(name, { ctrl = false, mod = false } = {}) {
      for (const type of ['rawKeyDown', 'keyUp']) {
        await send('Input.dispatchKeyEvent', { type, key: name, code: CODES[name] ?? name, windowsVirtualKeyCode: KEYS[name], modifiers: ctrl || (mod && !isMac) ? 2 : mod ? 4 : 0 });
      }
      await sleep(50);
    },
    // The open list: { names, selected } once it shows (waits up to `ms`), else null.
    async list(ms = 8000) {
      await until(LIST, ms);
      return evaluate(`(() => { const list = ${LIST}; if (!list) return null; const rows = [...list.children];
        const name = (row) => /^[A-Za-z0-9_]+/.exec(row.children[0].textContent)[0];
        return { names: rows.map(name), selected: name(rows.find((row) => row.style.background)) }; })()`);
    },
    lastLine: () => evaluate(`${CM}.getLine(${CM}.lastLine())`),
    toggle: () => evaluate(`${BUTTONS}.find((b) => b.hasAttribute('aria-pressed')).click()`).then(() => sleep(400)),
    toggleLabel: () => evaluate(`${BUTTONS}.find((b) => b.hasAttribute('aria-pressed')).getAttribute('aria-pressed') === 'true' ? 'on' : 'off'`),
    toggleVisible: () => evaluate(`${BUTTONS}.find((b) => b.hasAttribute('aria-pressed')).style.display !== 'none'`),
  };
  for (const test of editorTests) {
    const started = Date.now();
    let problem = null;
    try {
      await tools.language('C++17');
      await test.run(tools, (ok, message) => { if (!ok) problem ??= message; });
    } catch (e) {
      problem = `(test error) ${e.message}`;
    }
    total++;
    console.log(`${problem ? '✗' : '✓'} editor/${test.name} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
    if (problem) {
      failed++;
      console.log(`    ${problem}`);
    }
  }
}

// ---- Workbooks window: the group's workbook names only, without reading the workbooks themselves
if (workbookTest) {
  total++;
  let problem = null;
  try {
    await send('Page.navigate', { url: 'https://www.acmicpc.net/group/workbook/7' }); // registers the group
    const TOGGLE = `[...document.querySelectorAll('button')].find((b) => b.textContent.includes('문제집'))`;
    if (!await until(TOGGLE, 15000)) throw new Error('the 📚 문제집 button is missing');
    await sleep(300);
    requested.length = 0;
    await evaluate(`${TOGGLE}.click()`);
    const LINKS = `[...document.querySelectorAll('a[href*="/group/workbook/view/"]')].filter((a) => !a.closest('table'))`;
    if (!await until(`${LINKS}.length === 2`, 15000)) throw new Error('the window must list the two workbook names');
    const names = await evaluate(`${LINKS}.map((a) => a.textContent + ' ' + a.getAttribute('href')).join(' | ')`);
    if (names !== 'Week 1 implementation /group/workbook/view/7/101 | Week 2 graphs /group/workbook/view/7/102') throw new Error(`wrong names or links: ${names}`);
    if (!await evaluate(`document.body.innerText.includes('Test group')`)) throw new Error('the group name must be shown');
    await sleep(1500);
    if (requested.join() !== '/group/workbook/7') throw new Error(`only the group's list page may be requested: ${requested.join(', ')}`);
  } catch (e) {
    problem = e.message;
  }
  console.log(`${problem ? '✗' : '✓'} workbook/names`);
  if (problem) {
    failed++;
    console.log(`    ${problem}`);
  }
}

// ---- Workbooks window: a workbook's own page can be kept as a shortcut, apart from the groups
if (shortcutTest) {
  total++;
  let problem = null;
  const TOGGLE = `[...document.querySelectorAll('button')].find((b) => b.textContent.includes('📚'))`;
  const button = (text) => `[...document.querySelectorAll('button')].find((b) => b.textContent.includes(${JSON.stringify(text)}))`;
  const SHORTCUTS = `[...document.querySelectorAll('a[href="/workbook/view/1152"]')].map((a) => a.textContent).join()`;
  const openWindow = async (url) => {
    await send('Page.navigate', { url });
    if (!await until(TOGGLE, 15000)) throw new Error('the 📚 문제집 button is missing');
    await sleep(300);
    await evaluate(`${TOGGLE}.click()`);
    if (!await until(`document.body.innerText.includes('Shortcuts')`, 5000)) throw new Error('the Shortcuts section is missing');
  };
  try {
    await openWindow('https://www.acmicpc.net/workbook/view/1152');
    if (await evaluate(SHORTCUTS)) throw new Error('there must be no shortcut before adding one');
    requested.length = 0;
    await evaluate(`${button('＋ Add this workbook: Past exams')}.click()`);
    if (!await until(`${SHORTCUTS} === 'Past exams'`, 5000)) throw new Error(`the name must appear once added: ${await evaluate(SHORTCUTS)}`);
    if (!await until(`!!${button('✓ Added')}`, 5000)) throw new Error('the button must say "Added" afterwards');
    if (requested.length) throw new Error(`adding must not ask BOJ for anything: ${requested.join(', ')}`);
    // Another page: the shortcut is listed, and there is nothing to add here.
    await openWindow('https://www.acmicpc.net/workbook/top');
    if (await evaluate(SHORTCUTS) !== 'Past exams') throw new Error('the shortcut must be listed on other pages too');
    if (await evaluate(`!!${button('Add this workbook')}`)) throw new Error('there must be no add button off a workbook page');
    await evaluate(`${button('✕')}.click()`);
    if (!await until(`${SHORTCUTS} === ''`, 5000)) throw new Error('✕ must remove it');
  } catch (e) {
    problem = e.message;
  }
  console.log(`${problem ? '✗' : '✓'} workbook/shortcut`);
  if (problem) {
    failed++;
    console.log(`    ${problem}`);
  }
}

// ---- the bar above the editor, the status line, the bottom panel and the marks in the editor
if (frameTest) {
  total++;
  let problem = null;
  const CM = `document.querySelector('.CodeMirror').CodeMirror`;
  const BAR = `document.querySelector('#boj-panel-code-buttons')`;
  // SHOT_DIR=<folder>: save pictures of the page along the way (for looking at the layout).
  const shot = async (name) => {
    if (!process.env.SHOT_DIR) return;
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false });
    await sleep(500);
    const { result: { data } } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(process.env.SHOT_DIR, `${name}.png`), Buffer.from(data, 'base64'));
    await send('Emulation.clearDeviceMetricsOverride');
  };
  try {
    await send('Page.navigate', { url: 'https://www.acmicpc.net/submit/998' });
    if (!await until(`document.querySelector('#boj-problem-panel h2') && ${BUTTONS}.length`, 30000)) throw new Error('the extension did not appear');
    await sleep(500);
    await evaluate(`document.querySelector('#language').selectedIndex = ${Object.values(LANGUAGES).indexOf('C++17')}`);
    // The Testcase tab is open with the page, showing the problem's examples.
    if (!await until(`/Case 1[\\s\\S]*Input[\\s\\S]*Output/.test(document.querySelector('#boj-bottom-panel').innerText)`, 5000)) throw new Error(`the Testcase tab must be open with the first example when the page opens: ${await evaluate(`document.querySelector('#boj-bottom-panel').innerText`)}`);

    const layout = await evaluate(`(() => {
      const cm = document.querySelector('.CodeMirror');
      const status = document.querySelector('#boj-editor-status');
      const panel = document.querySelector('#boj-bottom-panel');
      return [document.querySelector('#boj-editor-actions').nextElementSibling === ${BAR} && ${BAR}.nextElementSibling === cm, cm.nextElementSibling === status, status.nextElementSibling === panel].join();
    })()`);
    if (layout !== 'true,true,true') throw new Error(`Run, the card's header, editor, status line and panel must follow each other: ${layout}`);

    // Dragging the line between the problem and the page resizes both; a double click resets.
    const drag = async (fromX, toX, y = 300) => {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: fromX, y, button: 'left', clickCount: 1 });
      for (let i = 1; i <= 5; i++) {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: fromX + ((toX - fromX) * i) / 5, y, button: 'left', buttons: 1 });
        await sleep(30);
      }
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: toX, y, button: 'left', clickCount: 1 });
      await sleep(100);
    };
    const widths = `[document.querySelector('#boj-problem-panel').getBoundingClientRect().width, parseFloat(getComputedStyle(document.body).marginLeft), innerWidth].map(Math.round).join()`;
    const [, , viewport] = (await evaluate(widths)).split(',').map(Number);
    const lineX = Math.round(await evaluate(`document.querySelector('#boj-problem-divider').getBoundingClientRect().left + 4`));
    await drag(lineX, Math.round(viewport * 0.3));
    const [panelWidth, margin] = (await evaluate(widths)).split(',').map(Number);
    if (Math.abs(panelWidth - viewport * 0.3) > 3 || Math.abs(margin - panelWidth) > 1) throw new Error(`dragging the divider to 30% must resize the panel and the page: ${await evaluate(widths)}`);
    await evaluate(`document.querySelector('#boj-problem-divider').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))`);
    const [resetWidth] = (await evaluate(widths)).split(',').map(Number);
    if (Math.abs(resetWidth - viewport * 0.45) > 3) throw new Error(`a double click must put the width back: ${await evaluate(widths)}`);

    // Left to right as shown (CSS order): Run above the card; Auto, then the three icons in its header.
    const shown = await evaluate(`[...document.querySelectorAll('#boj-editor-actions button, #boj-panel-code-buttons button')].filter((b) => b.offsetParent)
      .map((b) => [b, b.getBoundingClientRect()]).sort(([, p], [, q]) => (p.bottom <= q.top ? -1 : q.bottom <= p.top ? 1 : p.left - q.left)).map(([b]) => b)
      .map((b) => b.textContent.trim() || b.title.split(/[:(]/)[0].trim()).join(' | ')`);
    const wanted = /^Run the examples \| 제출 \| ●Auto \| Template \| Drafts( \d+)? \| Keyboard shortcuts$/;
    if (!wanted.test(shown)) throw new Error(`unexpected buttons: ${shown}`);

    await evaluate(`${CM}.setValue('int main() {\\n  int x = ;\\n}\\n'); ${CM}.setCursor({ line: 1, ch: 3 })`);
    if (!await until(`document.querySelector('#boj-editor-status').innerText.includes('Ln 2, Col 4')`, 3000)) throw new Error('the status line must show the cursor position');

    // Run with a compile error: listed in the Test Result tab and marked in the editor.
    await evaluate(`document.querySelector('#boj-run').click()`);
    if (!await until(`/Compile Error/.test(${RESULT}.innerText)`, 120000)) throw new Error(`Run did not report the compile error: ${await evaluate(`${RESULT}.innerText`)}`);
    if (!await until(`!!document.querySelector('.CodeMirror .boj-line-error') && !!document.querySelector('.CodeMirror .boj-mark-error')`, 3000)) throw new Error('the error line must be marked in the editor');
    await shot('compile-error');
    await evaluate(`${CM}.replaceRange(' ', { line: 0, ch: 0 })`);
    if (!await until(`!document.querySelector('.CodeMirror .boj-line-error')`, 3000)) throw new Error('an edit must clear the marks');

    // Clicking the open Test Result tab folds the panel; the Testcase tab opens the examples.
    const TAB = (name) => `[...document.querySelectorAll('#boj-bottom-panel button')].find((b) => b.textContent.startsWith('${name}'))`;
    await evaluate(`${TAB('Test Result')}.click()`);
    if (!await until(`!document.querySelector('#boj-bottom-panel').innerText.includes('Compile Error')`, 3000)) throw new Error('clicking the open tab must fold the panel');
    await evaluate(`${TAB('Testcase')}.click()`);
    if (!await until(`/Case 1[\\s\\S]*Input/.test(document.querySelector('#boj-bottom-panel').innerText)`, 5000)) throw new Error('the Testcase tab must show the examples');
    await shot('examples');
    // + adds a case of my own and shows it (a blank one: it does not change what runs).
    await evaluate(`[...document.querySelectorAll('#boj-bottom-panel button')].find((b) => b.textContent === '+').click()`);
    if (!await until(`/Case 3[\\s\\S]*Expected output/.test(document.querySelector('#boj-bottom-panel').innerText)`, 5000)) throw new Error('+ must add Case 3 (after the two examples) and show it');

    // Run with a wrong answer: one case at a time behind chips, the first wrong one shown.
    await evaluate(`${CM}.setValue('#include <cstdio>\\nint main() { puts("nope"); }\\n')`);
    await evaluate(`document.querySelector('#boj-run').click()`);
    if (!await until(`/Wrong Answer/.test(${RESULT}.innerText)`, 120000)) throw new Error(`Run did not finish: ${await evaluate(`${RESULT}.innerText`)}`);
    const result = await evaluate(`${RESULT}.innerText`);
    if (!/✕\s*Case 1[\s\S]*✕\s*Case 2/.test(result) || (result.match(/Input/g) ?? []).length !== 1) throw new Error(`the result must show chips and one case: ${result.slice(0, 300)}`);
    await shot('result');

    // No button of the extension may submit the form. (Only the bar and the tab row: the buttons
    // inside the Testcase tab would change the saved examples that later tests rely on.)
    await evaluate(`[...document.querySelectorAll('#boj-panel-code-buttons button, #boj-bottom-panel > div:first-child button')]
      .filter((b) => b.id !== 'boj-run').forEach((b) => b.click())`);
    await sleep(500);
    const submits = await evaluate('window.submits');
    if (submits) throw new Error(`the extension's buttons submitted the form ${submits} time(s)`);
    // BOJ's own submit button sits next to Run and still submits (the fake page only counts it).
    if (await evaluate(`document.querySelector('#submit_button').parentElement.id`) !== 'boj-editor-actions') throw new Error('the submit button must be moved next to Run');
    await evaluate(`document.querySelector('#submit_button').click()`);
    await sleep(300);
    if (await evaluate('window.submits') !== 1) throw new Error(`BOJ's submit button must still submit once: ${await evaluate('window.submits')}`);
  } catch (e) {
    problem = e.message;
  }
  console.log(`${problem ? '✗' : '✓'} frame/editor-bar`);
  if (problem) {
    failed++;
    console.log(`    ${problem}`);
  }
}

// ---- closing the last window lets go of the loaded runtimes; they load again when needed.
// Last, because it closes the page the other tests use.
if (cleanupTest) {
  total++;
  let problem = null;
  const offscreenOpen = async () => (await targets()).some((t) => t.url.includes('/src/runtimes/offscreen.html'));
  const waitFor = async (check, ms) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await check()) return true;
    return false;
  };
  const solution = { file: 'main.py', code: readFileSync(join(WARM_DIR, 'main.py'), 'utf8') };
  const open = async () => {
    await send('Page.navigate', { url: 'https://www.acmicpc.net/submit/998' });
    await until(`document.querySelector('#boj-problem-panel h2') && ${BUTTONS}.length`, 30000);
    await sleep(500);
  };
  try {
    await open();
    if (!(await run(solution)).startsWith('Accepted')) throw new Error('the run before closing failed');
    if (!await offscreenOpen()) throw new Error('the runtime (offscreen document) must be up after a run');
    // Close every window.
    for (const t of (await targets()).filter((x) => x.type === 'page')) await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`);
    if (!await waitFor(async () => !await offscreenOpen(), 10000)) throw new Error('the runtime is still up after every window was closed');
    // A new window: everything works again.
    const page = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve) => { ws.onopen = resolve; });
    await enable();
    await open();
    const again = await run(solution);
    if (!again.startsWith('Accepted')) throw new Error(`the run in the reopened window failed: ${again.slice(0, 120)}`);
    if (!await offscreenOpen()) throw new Error('the runtime must come back on the next run');
  } catch (e) {
    problem = e.message;
  }
  console.log(`${problem ? '✗' : '✓'} cleanup/windows-closed`);
  if (problem) {
    failed++;
    console.log(`    ${problem}`);
  }
}
console.log(`\n${total - failed} / ${total} passed`);
finish(failed ? 1 : 0);
