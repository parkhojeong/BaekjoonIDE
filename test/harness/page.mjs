// Working with the fake submit page: opening it, the extension's parts, running code.
import { LANGUAGES, languageIndex, sleep } from './common.mjs';

export const BUTTONS = `[...document.querySelectorAll('#boj-panel-buttons button, #boj-editor-actions button, #boj-panel-code-buttons button')]`;
export const RESULT = `document.querySelector('#boj-panel-result')`;
export const CM = `document.querySelector('.CodeMirror').CodeMirror`;
const FINISHED = `/Accepted|Wrong Answer|Runtime Error|Time Limit Exceeded|Finished|Compile Error|Syntax Error|Could not|not found|are supported|no examples to run/.test(${RESULT}.innerText)`;
const READY = `document.querySelector('#boj-problem-panel h2') && ${BUTTONS}.length`;

export function pageTools({ send, evaluate, until }) {
  let current = null; // the page last opened with reuse in mind

  // Go to a page (always loads it).
  async function navigate(url) {
    current = null;
    await send('Page.navigate', { url });
  }

  // Open /submit/<n> and wait until the extension is ready (the problem and its examples in
  // the panel). reuse: keep the page if the last call opened this same one and nothing was
  // opened since (tests that share a page). settle: ms to wait once ready. Throws if the
  // extension does not appear.
  async function openSubmit(n, { reuse = false, settle = 500 } = {}) {
    const url = `https://www.acmicpc.net/submit/${n}`;
    if (reuse && current === url) return;
    await navigate(url);
    if (!(await until(READY, 30000))) throw new Error('the extension did not appear on the submit page');
    await sleep(settle);
    if (reuse) current = url;
  }

  const setLanguage = (name) => evaluate(`document.querySelector('#language').selectedIndex = ${languageIndex(name)}`);

  // Run a solution ({ file, code }) with the Run button -> the Test Result tab's text.
  async function run(solution) {
    await setLanguage(LANGUAGES[solution.file]);
    await evaluate(`${CM}.setValue(${JSON.stringify(solution.code)})`);
    await evaluate(`${RESULT}.replaceChildren()`);
    await evaluate(`document.querySelector('#boj-run').click()`);
    if (!(await until(FINISHED, 120000))) return '(did not finish within 2 minutes)';
    return evaluate(`${RESULT}.innerText`);
  }

  return { navigate, openSubmit, setLanguage, run };
}
