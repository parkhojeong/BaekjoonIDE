// Runs one compiled WASI program with the given stdin. Started fresh for every run so
// the page can terminate() it on timeout (infinite loops).
//
// Output is also streamed to the page as it is written ({ chunk }), so that what a
// program printed before being killed for a timeout is not lost: debug prints matter
// most exactly when a program hangs.
import { WASI, File, OpenFile, ConsoleStdout } from '../../../third_party/wasi-shim.js';

const LIMIT = 1024 * 1024; // per stream; beyond this output is dropped and marked truncated

self.onmessage = async ({ data: { module, input } }) => {
  const streams = {
    stdout: { decoder: new TextDecoder(), text: '', truncated: false },
    stderr: { decoder: new TextDecoder(), text: '', truncated: false },
  };
  const writer = (name) => (bytes) => {
    const s = streams[name];
    if (s.truncated) return;
    let piece = s.decoder.decode(bytes, { stream: true });
    if (s.text.length + piece.length > LIMIT) {
      piece = piece.slice(0, LIMIT - s.text.length);
      s.truncated = true;
    }
    s.text += piece;
    self.postMessage({ chunk: true, stream: name, text: piece, truncated: s.truncated });
  };

  const wasi = new WASI(
    [],
    [],
    [
      new OpenFile(new File(new TextEncoder().encode(input))),
      new ConsoleStdout(writer('stdout')),
      new ConsoleStdout(writer('stderr')),
    ],
  );
  const started = performance.now();
  let exitCode = 0;
  let error = null;
  let stack = null;
  let trap = null;
  Error.stackTraceLimit = 50; // stack trace shown on runtime errors (stack-trace.js)
  let instance = null;
  try {
    instance = await WebAssembly.instantiate(module, { wasi_snapshot_preview1: wasi.wasiImport });
    exitCode = wasi.start(instance);
  } catch (e) {
    // A trap leaves the program's memory intact: flush stdio buffers so output printed
    // before the error still shows up.
    try {
      instance?.exports.fflush?.(0);
    } catch {
      /* buffers in a broken state */
    }
    stack = typeof e?.stack === 'string' ? e.stack : null;
    trap = `${e?.name ?? 'Error'}: ${e?.message ?? e}`; // raw, e.g. "RuntimeError: remainder by zero"
    error = /call stack/i.test(e?.message)
      ? 'Recursion too deep (the browser allows about 10,000 levels; may be fine on BOJ)'
      : `Runtime error: ${explain(e?.message ?? String(e))}`;
  }
  self.postMessage({
    stdout: streams.stdout.text,
    stderr: streams.stderr.text,
    stdoutTruncated: streams.stdout.truncated,
    stderrTruncated: streams.stderr.truncated,
    exitCode,
    error,
    trap,
    stack,
    ms: Math.round(performance.now() - started),
  });
};

// WebAssembly trap messages, explained.
function explain(message) {
  const known = {
    'divide by zero': 'division by zero',
    'remainder by zero': 'remainder by zero',
    'integer overflow': 'integer overflow (e.g. INT_MIN / -1)',
    'memory access out of bounds': 'memory access out of bounds (check array indexes)',
    unreachable: 'the program was aborted (failed assert, abort, out-of-range .at(), ...)',
    'float unrepresentable in integer range': 'a floating-point value that does not fit an integer',
    'null function or function signature mismatch': 'invalid function call',
  };
  return known[message] ? `${known[message]} [${message}]` : message;
}
