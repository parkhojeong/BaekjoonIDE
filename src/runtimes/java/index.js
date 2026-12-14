// Java: one Worker compiles with javac and TeaVM (compile-worker.js), then one Worker per
// input runs the resulting module (run-worker.js). Completion is complete.js.
import { runOnce, keepSpares, hasSpare, pooled, MAX_PARALLEL } from '../run-once.js';
import { completeJava } from './complete.js';

const COMPILE_WORKER = new URL('./compile-worker.js', import.meta.url);
const RUN_WORKER = new URL('./run-worker.js', import.meta.url);

// The load time limit doubles as the compile time limit.
const compile = (msg) => runOnce(COMPILE_WORKER, { code: msg.code }, { waitForStart: true })
  .then((r) => (r.output == null ? { ok: false, output: r.error ?? 'Compilation failed.' } : r));

// msg: { code } -> { ok, output }
async function check(msg) {
  const { ok, output } = await compile(msg);
  keepSpares(COMPILE_WORKER, 1);
  return { ok, output };
}

// msg: { code, inputs } -> { ok, output, results? } (one result per input).
async function run(msg) {
  const compiled = await compile(msg);
  if (!compiled.ok) {
    keepSpares(COMPILE_WORKER, 1);
    return { ok: false, output: compiled.output };
  }
  const results = await pooled(msg.inputs, MAX_PARALLEL,
    (input) => runOnce(RUN_WORKER, { wasm: compiled.wasm, input }, { waitForStart: true }));
  keepSpares(COMPILE_WORKER, 1); // after the runs, so loading it does not slow them down
  return { ok: true, output: compiled.output, results };
}

export default { check, run, complete: completeJava, isWarm: () => hasSpare(COMPILE_WORKER) };
