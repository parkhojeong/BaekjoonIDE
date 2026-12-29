// indent: Tab on a selection indents its lines (BOJ's own Tab would type spaces over it);
// Shift-Tab takes the indent off; with nothing selected Tab is BOJ's again.
import { sleep } from '../harness/common.mjs';

const CM = `document.querySelector('.CodeMirror').CodeMirror`;

export default () => [
  {
    name: 'indent',
    async run({ openSubmit, evaluate, until, send }) {
      await openSubmit(1000);
      if (!(await until(`!!document.querySelector('.CodeMirror')`, 3000))) throw new Error('no editor');
      const key = async (shift) => {
        const base = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 };
        await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
        await sleep(50);
      };
      const value = () => evaluate(`${CM}.getValue()`);

      await evaluate(
        `${CM}.setValue('int a;\\nint b;\\nint c;\\n'); ${CM}.focus(); ${CM}.setSelection({ line: 0, ch: 2 }, { line: 1, ch: 3 })`,
      );
      await key(false);
      if ((await value()) !== '    int a;\n    int b;\nint c;\n')
        throw new Error(`Tab on a selection must indent its lines: ${JSON.stringify(await value())}`);
      if (!(await evaluate(`${CM}.somethingSelected()`))) throw new Error('the lines must stay selected');
      await key(false);
      if ((await value()) !== '        int a;\n        int b;\nint c;\n')
        throw new Error(`again: ${JSON.stringify(await value())}`);
      await key(true);
      await key(true);
      if ((await value()) !== 'int a;\nint b;\nint c;\n')
        throw new Error(`Shift-Tab must take the indent off: ${JSON.stringify(await value())}`);

      // Nothing selected: BOJ's own Tab (spaces at the cursor).
      await evaluate(`${CM}.setCursor({ line: 2, ch: 0 })`);
      await key(false);
      if ((await value()) !== 'int a;\nint b;\n    int c;\n')
        throw new Error(`Tab with nothing selected must stay BOJ's: ${JSON.stringify(await value())}`);
    },
  },
];
