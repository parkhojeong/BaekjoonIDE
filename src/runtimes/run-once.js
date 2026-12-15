// Shared by the language runtimes: running a program once in its own Worker, with a time
// limit, and keeping spare Workers ready.

const RUN_TIMEOUT_MS = 5000;
const LOAD_TIMEOUT_MS = 30000; // for a runtime to load before the program starts
export const MAX_PARALLEL = 4; // Python / Java runs at once: each one loads its own runtime

// A Worker runs one program and is then thrown away, but Python and the Java compiler take
// a second or more to load. So spares are kept: Workers started ahead of time, which load
// their runtime as soon as they start (python/run-worker.js, java/compile-worker.js). After
// the first use of a language, the next run finds its runtime already loaded.
// workerFile: the Worker script's URL (new URL('./x-worker.js', import.meta.url)).
const spares = new Map(); // worker URL -> [Worker]
const startWorker = (file) => new Worker(file, { type: 'module' });
const takeWorker = (file) => spares.get(file.href)?.shift() ?? startWorker(file);
export function keepSpares(file, count) {
  const list = spares.get(file.href) ?? [];
  spares.set(file.href, list);
  while (list.length < count) list.push(startWorker(file));
}
export const hasSpare = (file) => !!spares.get(file.href)?.length;

// One fresh Worker per run, so an infinite loop can be killed with terminate().
// The time limit counts from the worker's { started } message when it sends one (a
// runtime that has to load first), otherwise from now.
export function runOnce(workerFile, payload, { waitForStart = false } = {}) {
  return new Promise((resolve) => {
    const runner = takeWorker(workerFile);
    // Output streamed so far; kept if the program has to be killed.
    // console: both streams interleaved in the order they were written, like an IDE console.
    const partial = { stdout: '', stderr: '', stdoutTruncated: false, stderrTruncated: false, console: [] };
    const stop = (result) => {
      runner.terminate();
      resolve(result);
    };
    const limit = () =>
      setTimeout(() => stop({ timeout: true, timeoutMs: RUN_TIMEOUT_MS, ...partial }), RUN_TIMEOUT_MS);
    let timer = waitForStart
      ? setTimeout(() => stop({ error: 'The runtime did not load (timed out)' }), LOAD_TIMEOUT_MS)
      : limit();
    const finish = (result) => {
      clearTimeout(timer);
      stop({ ...result, console: partial.console });
    };
    runner.onmessage = ({ data }) => {
      if (data.started) {
        clearTimeout(timer);
        timer = limit();
        return;
      }
      if (!data.chunk) return finish(data);
      partial[data.stream] += data.text;
      partial[`${data.stream}Truncated`] = data.truncated;
      const last = partial.console[partial.console.length - 1];
      if (last?.stream === data.stream) last.text += data.text;
      else if (data.text) partial.console.push({ stream: data.stream, text: data.text });
    };
    runner.onerror = (e) => finish({ error: `Runner error: ${e.message}` });
    runner.postMessage(payload);
  });
}

// At most `limit` tasks at a time, results in order.
export async function pooled(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  const lane = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await task(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return results;
}
