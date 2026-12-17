// frame/editor-bar: the parts around the editor. Run and BOJ's submit above it, the card's
// header and status line, the bottom panel with its tabs, the marks in the editor, and the
// divider between the problem and the page. None of the extension's buttons may submit.
import { sleep } from '../harness/common.mjs';
import { CM, RESULT } from '../harness/page.mjs';

const BAR = `document.querySelector('#boj-panel-code-buttons')`;

export default () => [
  {
    name: 'frame/editor-bar',
    async run({ openSubmit, setLanguage, send, evaluate, until, shot }) {
      await openSubmit(998);
      await setLanguage('C++17');
      // The Testcase tab is open with the page, showing the problem's examples.
      if (
        !(await until(
          `/Case 1[\\s\\S]*Input[\\s\\S]*Output/.test(document.querySelector('#boj-bottom-panel').innerText)`,
          5000,
        ))
      )
        throw new Error(
          `the Testcase tab must be open with the first example when the page opens: ${await evaluate(`document.querySelector('#boj-bottom-panel').innerText`)}`,
        );

      const layout = await evaluate(`(() => {
      const cm = document.querySelector('.CodeMirror');
      const status = document.querySelector('#boj-editor-status');
      const panel = document.querySelector('#boj-bottom-panel');
      return [document.querySelector('#boj-editor-actions').nextElementSibling === ${BAR} && ${BAR}.nextElementSibling === cm, cm.nextElementSibling === status, status.nextElementSibling === panel].join();
    })()`);
      if (layout !== 'true,true,true')
        throw new Error(`Run, the card's header, editor, status line and panel must follow each other: ${layout}`);

      // Dragging the line between the problem and the page resizes both; a double click resets.
      const drag = async (fromX, toX, y = 300) => {
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: fromX, y, button: 'left', clickCount: 1 });
        for (let i = 1; i <= 5; i++) {
          await send('Input.dispatchMouseEvent', {
            type: 'mouseMoved',
            x: fromX + ((toX - fromX) * i) / 5,
            y,
            button: 'left',
            buttons: 1,
          });
          await sleep(30);
        }
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: toX, y, button: 'left', clickCount: 1 });
        await sleep(100);
      };
      const widths = `[document.querySelector('#boj-problem-panel').getBoundingClientRect().width, parseFloat(getComputedStyle(document.body).marginLeft), innerWidth].map(Math.round).join()`;
      const [, , viewport] = (await evaluate(widths)).split(',').map(Number);
      const lineX = Math.round(
        await evaluate(`document.querySelector('#boj-problem-divider').getBoundingClientRect().left + 4`),
      );
      await drag(lineX, Math.round(viewport * 0.3));
      const [panelWidth, margin] = (await evaluate(widths)).split(',').map(Number);
      if (Math.abs(panelWidth - viewport * 0.3) > 3 || Math.abs(margin - panelWidth) > 1)
        throw new Error(`dragging the divider to 30% must resize the panel and the page: ${await evaluate(widths)}`);
      await evaluate(
        `document.querySelector('#boj-problem-divider').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))`,
      );
      const [resetWidth] = (await evaluate(widths)).split(',').map(Number);
      if (Math.abs(resetWidth - viewport * 0.45) > 3)
        throw new Error(`a double click must put the width back: ${await evaluate(widths)}`);

      // Left to right as shown (CSS order): Run above the card; Auto, then A− / A+ and the three icons in its header.
      const shown =
        await evaluate(`[...document.querySelectorAll('#boj-editor-actions button, #boj-panel-code-buttons button')].filter((b) => b.offsetParent)
      .map((b) => [b, b.getBoundingClientRect()]).sort(([, p], [, q]) => (p.bottom <= q.top ? -1 : q.bottom <= p.top ? 1 : p.left - q.left)).map(([b]) => b)
      .map((b) => b.textContent.trim() || b.title.split(/[:(]/)[0].trim()).join(' | ')`);
      const wanted =
        /^Run the examples \| 제출 \| Start \| ●Auto \| A− \| A\+ \| Template \| Drafts( \d+)? \| Keyboard shortcuts$/;
      if (!wanted.test(shown)) throw new Error(`unexpected buttons: ${shown}`);

      await evaluate(`${CM}.setValue('int main() {\\n  int x = ;\\n}\\n'); ${CM}.setCursor({ line: 1, ch: 3 })`);
      if (!(await until(`document.querySelector('#boj-editor-status').innerText.includes('Ln 2, Col 4')`, 3000)))
        throw new Error('the status line must show the cursor position');

      // Run with a compile error: listed in the Test Result tab and marked in the editor.
      await evaluate(`document.querySelector('#boj-run').click()`);
      if (!(await until(`/Compile Error/.test(${RESULT}.innerText)`, 120000)))
        throw new Error(`Run did not report the compile error: ${await evaluate(`${RESULT}.innerText`)}`);
      if (
        !(await until(
          `!!document.querySelector('.CodeMirror .boj-line-error') && !!document.querySelector('.CodeMirror .boj-mark-error')`,
          3000,
        ))
      )
        throw new Error('the error line must be marked in the editor');
      await shot('compile-error');
      await evaluate(`${CM}.replaceRange(' ', { line: 0, ch: 0 })`);
      if (!(await until(`!document.querySelector('.CodeMirror .boj-line-error')`, 3000)))
        throw new Error('an edit must clear the marks');

      // Clicking the open Test Result tab folds the panel; the Testcase tab opens the examples.
      const TAB = (name) =>
        `[...document.querySelectorAll('#boj-bottom-panel button')].find((b) => b.textContent.startsWith('${name}'))`;
      await evaluate(`${TAB('Test Result')}.click()`);
      if (!(await until(`!document.querySelector('#boj-bottom-panel').innerText.includes('Compile Error')`, 3000)))
        throw new Error('clicking the open tab must fold the panel');
      await evaluate(`${TAB('Testcase')}.click()`);
      if (!(await until(`/Case 1[\\s\\S]*Input/.test(document.querySelector('#boj-bottom-panel').innerText)`, 5000)))
        throw new Error('the Testcase tab must show the examples');
      await shot('examples');
      // + adds a case of my own and shows it (a blank one: it does not change what runs).
      await evaluate(
        `[...document.querySelectorAll('#boj-bottom-panel button')].find((b) => b.textContent === '+').click()`,
      );
      if (
        !(await until(
          `/Case 3[\\s\\S]*Expected output/.test(document.querySelector('#boj-bottom-panel').innerText)`,
          5000,
        ))
      )
        throw new Error('+ must add Case 3 (after the two examples) and show it');

      // Run with a wrong answer: one case at a time behind chips, the first wrong one shown.
      await evaluate(`${CM}.setValue('#include <cstdio>\\nint main() { puts("nope"); }\\n')`);
      await evaluate(`document.querySelector('#boj-run').click()`);
      if (!(await until(`/Wrong Answer/.test(${RESULT}.innerText)`, 120000)))
        throw new Error(`Run did not finish: ${await evaluate(`${RESULT}.innerText`)}`);
      const result = await evaluate(`${RESULT}.innerText`);
      if (!/✕\s*Case 1[\s\S]*✕\s*Case 2/.test(result) || (result.match(/Input/g) ?? []).length !== 1)
        throw new Error(`the result must show chips and one case: ${result.slice(0, 300)}`);
      await shot('result');

      // No button of the extension may submit the form. (Only the bar and the tab row: the buttons
      // inside the Testcase tab would change the saved examples that later tests rely on.)
      await evaluate(`[...document.querySelectorAll('#boj-panel-code-buttons button, #boj-bottom-panel > div:first-child button')]
      .filter((b) => b.id !== 'boj-run').forEach((b) => b.click())`);
      await sleep(500);
      const submits = await evaluate('window.submits');
      if (submits) throw new Error(`the extension's buttons submitted the form ${submits} time(s)`);
      // BOJ's own submit button sits next to Run and still submits (the fake page only counts it).
      if ((await evaluate(`document.querySelector('#submit_button').parentElement.id`)) !== 'boj-editor-actions')
        throw new Error('the submit button must be moved next to Run');
      await evaluate(`document.querySelector('#submit_button').click()`);
      await sleep(300);
      if ((await evaluate('window.submits')) !== 1)
        throw new Error(`BOJ's submit button must still submit once: ${await evaluate('window.submits')}`);
    },
  },
];
