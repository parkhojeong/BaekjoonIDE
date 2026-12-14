// Python: checking and running on Pyodide (run-worker.js, one Worker per run) and
// completing (complete-worker.js, complete.py).
import { runOnce, keepSpares, hasSpare, pooled, MAX_PARALLEL } from '../run-once.js';

const RUN_WORKER = new URL('./run-worker.js', import.meta.url);
const python = (payload) => runOnce(RUN_WORKER, payload, { waitForStart: true });
let spareCount = 1; // as many as the last run used at once

// msg: { code } -> { ok, output }
const check = (msg) => python({ op: 'check', code: msg.code }).finally(() => keepSpares(RUN_WORKER, spareCount));

// msg: { code, inputs } -> { ok, output, results? }. A syntax error counts as a compile error.
async function run(msg) {
  const results = await pooled(msg.inputs, MAX_PARALLEL, (input) => python({ op: 'run', code: msg.code, input }));
  // Started only now, so loading them does not slow the run down.
  spareCount = Math.max(1, Math.min(msg.inputs.length, MAX_PARALLEL));
  keepSpares(RUN_WORKER, spareCount);
  const broken = results.find((r) => r.compileError);
  if (broken) return { ok: false, output: broken.compileError };
  return { ok: true, output: '', results };
}

// The completion Worker: started on demand, one shared instance, dropped after some idle
// minutes (it keeps a whole Python interpreter loaded).
const IDLE_MS = 10 * 60 * 1000;
const ANSWER_MS = 20000; // includes loading Python the first time
let worker = null;
let idleTimer = null;
let nextId = 0;
const pending = new Map();

function stop() {
  worker?.terminate();
  worker = null;
  for (const resolve of pending.values()) resolve({ ok: false });
  pending.clear();
}

// msg: { code, line, col, prefix } -> { ok, items, more }. Never rejects.
function complete({ code, line, col, prefix }) {
  clearTimeout(idleTimer);
  if (!worker) {
    worker = new Worker(new URL('./complete-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      pending.get(data.id)?.(data);
      pending.delete(data.id);
    };
    worker.onerror = stop;
  }
  return new Promise((resolve) => {
    const id = nextId++;
    // An analysis that never comes back (it should not happen) takes the Worker with it.
    const timeout = setTimeout(stop, ANSWER_MS);
    pending.set(id, (result) => {
      clearTimeout(timeout);
      resolve(result);
      if (pending.size === 0) idleTimer = setTimeout(stop, IDLE_MS);
    });
    worker.postMessage({ id, code, line, col, prefix });
  });
}

export default { check, run, complete, isWarm: () => hasSpare(RUN_WORKER) };
