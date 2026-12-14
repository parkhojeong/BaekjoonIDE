// Offscreen document: hosts the language runtimes (service workers cannot start Workers)
// and answers the requests forwarded by the background service worker.
import clang from './clang/index.js';
import python from './python/index.js';
import java from './java/index.js';

// msg.runtime (core/language.js) -> its runtime: { check, run, complete, isWarm }.
const RUNTIMES = { clang, python, java };
// msg.type -> the runtime's function that answers it.
const HANDLERS = { 'syntax-check': 'check', 'run-samples': 'run', complete: 'complete' };

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.target !== 'offscreen') return;
  const runtime = RUNTIMES[msg.runtime ?? 'clang'];
  // Would this runtime have to load first? (for the wait message, features/check-run/code-job.js)
  if (msg.type === 'runtime-status') {
    sendResponse({ warm: !!runtime?.isWarm() });
    return;
  }
  const job = runtime?.[HANDLERS[msg.type]]?.(msg);
  if (!job) return;
  job.then(sendResponse, (e) => sendResponse({ ok: false, output: String(e?.message ?? e) }));
  return true;
});
