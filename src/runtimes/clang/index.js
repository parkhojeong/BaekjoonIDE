// C / C++: checking, running and completing with clang (clang-worker.js) and running the
// compiled programs (run-worker.js).
import { runOnce } from '../run-once.js';
import { stackMapper } from './stack-trace.js';

// The clang Worker: started on demand, one shared instance, then kept
// for as long as the offscreen document lives, so only the very first request waits for
// clang to load.
let worker = null;
let answered = false; // the Worker has clang loaded (it has answered a request)
let nextId = 0;
const pending = new Map();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./clang-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      answered = true;
      pending.get(data.id)?.(data);
      pending.delete(data.id);
    };
    worker.onerror = (e) => {
      for (const resolve of pending.values()) resolve({ ok: false, output: `Compiler error: ${e.message}` });
      pending.clear();
      worker?.terminate();
      worker = null;
      answered = false;
    };
  }
  return worker;
}

// op: 'check' | 'complete' | 'compile' (see clang-worker.js); request: its fields
// ({ code, cxx, std, ... }). Never rejects.
function callClang(op, { code, cxx, std, line, col, prefix, member }) {
  return new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, resolve);
    getWorker().postMessage({ id, op, code, cxx, std, line, col, prefix, member });
  });
}

const RUN_WORKER = new URL('./run-worker.js', import.meta.url);

// msg: { code, cxx, std, inputs } -> { ok, output, results? } (one result per input).
async function run(msg) {
  const compiled = await callClang('compile', msg);
  if (!compiled.ok) return { ok: false, output: compiled.output };
  const module = await WebAssembly.compile(compiled.wasm);
  // All cases at once so timeouts don't add up.
  const results = await Promise.all(msg.inputs.map((input) => runOnce(RUN_WORKER, { module, input })));
  // Runtime errors: turn the wasm stack into source lines ({ func, line }, innermost first).
  const where = stackMapper(new Uint8Array(compiled.wasm), msg.cxx ? 'main.cpp' : 'main.c');
  for (const r of results) {
    if (r.stack) {
      try { r.where = where(r.stack); } catch { /* no line info */ }
    }
    delete r.stack;
  }
  return { ok: true, output: compiled.output, results };
}

export default {
  check: (msg) => callClang('check', msg),
  run,
  complete: (msg) => callClang('complete', msg),
  // Whether a request would be answered without loading clang first.
  isWarm: () => answered,
};
