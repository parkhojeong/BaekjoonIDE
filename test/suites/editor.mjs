// editor/<name>: the completion list in the editor, with real key presses. The tests are in
// test/editor.mjs; each gets the tools below and check(ok, message).
import EDITOR from '../editor.mjs';
import { languageIndex, sleep } from '../harness/common.mjs';
import { BUTTONS, CM } from '../harness/page.mjs';

const LIST = `[...document.body.children].find((d) => d.style.zIndex === '10000' && d.style.display === 'block')`;
const KEYS = { Enter: 13, Tab: 9, Escape: 27, ArrowDown: 40, ArrowUp: 38, Backspace: 8, ' ': 32, '.': 190 };
const CODES = { ' ': 'Space', '.': 'Period' };
const AUTO = `${BUTTONS}.find((b) => b.hasAttribute('aria-pressed'))`;

function editorTools({ send, evaluate, until }, isMac) {
  return {
    sleep,
    language: (name) => evaluate(`document.querySelector('#language').selectedIndex = ${languageIndex(name)}`),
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
        await send('Input.dispatchKeyEvent', {
          type,
          key: name,
          code: CODES[name] ?? name,
          windowsVirtualKeyCode: KEYS[name],
          modifiers: ctrl || (mod && !isMac) ? 2 : mod ? 4 : 0,
        });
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
    toggle: () => evaluate(`${AUTO}.click()`).then(() => sleep(400)),
    toggleLabel: () => evaluate(`${AUTO}.getAttribute('aria-pressed') === 'true' ? 'on' : 'off'`),
    toggleVisible: () => evaluate(`${AUTO}.style.display !== 'none'`),
  };
}

export default () =>
  EDITOR.map((test) => ({
    name: `editor/${test.name}`,
    async run(ctx) {
      await ctx.openSubmit(999, { reuse: true });
      const tools = editorTools(ctx, await ctx.evaluate(`/Mac|iPhone|iPad/.test(navigator.platform)`));
      let problem = null;
      try {
        await tools.language('C++17');
        await test.run(tools, (ok, message) => {
          if (!ok) problem ??= message;
        });
      } catch (e) {
        problem = `(test error) ${e.message}`;
      }
      if (problem) throw new Error(problem);
    },
  }));
