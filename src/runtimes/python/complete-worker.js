// Code completion for Python: a long-lived Pyodide (the program-run Workers are thrown
// away after each run; this one keeps its interpreter) running complete.py, which
// analyses the source without executing it.
//   { id, code, line, col, prefix } -> { id, ok, items, more }
import { loadPyodide } from '../../../third_party/pyodide/pyodide.mjs';

const ready = (async () => {
  const [pyodide, source] = await Promise.all([
    loadPyodide({ indexURL: new URL('../../../third_party/pyodide/', import.meta.url).href }),
    fetch(new URL('./complete.py', import.meta.url)).then((r) => r.text()),
  ]);
  const namespace = pyodide.globals.get('dict')();
  pyodide.runPython(source, { globals: namespace });
  return namespace.get('complete');
})();

self.onmessage = async ({ data: { id, code, line, col, prefix } }) => {
  try {
    const complete = await ready;
    self.postMessage({ id, ok: true, ...JSON.parse(complete(code, line, col, prefix ?? '')) });
  } catch (e) {
    self.postMessage({ id, ok: false, output: String(e?.message ?? e) });
  }
};
