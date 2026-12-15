// code-open: 소스 코드 공개 as a dropdown to the right of the language select. BOJ's radios
// stay in the form, hidden, and follow the dropdown (they are what is submitted).
const SELECT = `document.querySelector('#boj-code-open')`;
const CHECKED = `document.querySelector('input[name="code_open"]:checked').value`;

export default () => [
  {
    name: 'code-open',
    async run({ openSubmit, evaluate, until, shot }) {
      await openSubmit(1000);
      if (!(await until(`!!${SELECT}`, 3000))) throw new Error('the 소스 코드 공개 dropdown must show');

      const options = await evaluate(`[...${SELECT}.options].map((o) => o.value + ':' + o.textContent).join()`);
      if (options !== 'open:공개,close:비공개,onlyaccepted:맞았을 때만 공개') throw new Error(`options: ${options}`);
      if ((await evaluate(`${SELECT}.value`)) !== 'open')
        throw new Error('the dropdown must start at the checked radio');

      // Right of the language select, on its line; BOJ's own row hidden.
      const place = await evaluate(`(() => {
      const l = document.querySelector('#language').getBoundingClientRect(), s = ${SELECT}.getBoundingClientRect();
      return [s.left >= l.right, Math.abs((s.top + s.bottom) / 2 - (l.top + l.bottom) / 2) < 4,
        getComputedStyle(document.querySelector('#code-open-row')).display].join();
    })()`);
      if (place !== 'true,true,none')
        throw new Error(`the dropdown must sit right of the language, BOJ's row hidden: ${place}`);
      await shot('code-open');

      // The problem's menu at the top: short items (it may wrap beside the panel), little space
      // above and below it.
      const menu = await evaluate(`(() => {
      const m = document.querySelector('.problem-menu').getBoundingClientRect();
      const c = document.querySelector('.boj-submit-container').getBoundingClientRect();
      const f = document.querySelector('#submit_form').getBoundingClientRect();
      const item = Math.max(...[...document.querySelectorAll('.problem-menu a')].map((a) => a.getBoundingClientRect().height));
      return [Math.round(m.top - c.top), Math.round(item), Math.round(f.top - m.bottom)];
    })()`);
      if (menu[0] > 10 || menu[1] > 30 || menu[2] > 10)
        throw new Error(`the menu must be short with little space around it (above, item height, below): ${menu}`);

      // Beside the problem panel the form starts at the panel's edge: no fixed page width, no
      // column of labels. With the panel closed, BOJ's layout is back.
      const LEFT = `(() => {
      const panel = document.querySelector('#boj-problem-panel').getBoundingClientRect().right;
      const editor = document.querySelector('.CodeMirror').getBoundingClientRect().left;
      return Math.round(editor - panel);
    })()`;
      const gap = await evaluate(LEFT);
      if (gap < 0 || gap > 30) throw new Error(`beside the panel the editor must start within 30px of it: ${gap}px`);
      const labels = await evaluate(`getComputedStyle(document.querySelector('#submit_form .control-label')).display`);
      if (labels !== 'none') throw new Error("beside the panel BOJ's labels must go");
      await evaluate(`[...document.querySelectorAll('button')].find((b) => b.textContent === 'Hide problem').click()`);
      if (
        (await evaluate(`getComputedStyle(document.querySelector('#submit_form .control-label')).display`)) === 'none'
      )
        throw new Error('with the panel closed the labels must come back');
      await evaluate(`[...document.querySelectorAll('button')].find((b) => b.textContent === 'Show problem').click()`);

      await evaluate(`${SELECT}.value = 'onlyaccepted'; ${SELECT}.dispatchEvent(new Event('change'))`);
      if ((await evaluate(CHECKED)) !== 'onlyaccepted')
        throw new Error('choosing in the dropdown must check that radio');
      const sent = await evaluate(`new FormData(document.querySelector('#submit_form')).get('code_open')`);
      if (sent !== 'onlyaccepted') throw new Error(`the form must send the choice: ${sent}`);

      // The page changing a radio itself: the dropdown follows.
      await evaluate(
        `(() => { const r = document.querySelector('input[name="code_open"][value="close"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); })()`,
      );
      if ((await evaluate(`${SELECT}.value`)) !== 'close') throw new Error('the dropdown must follow the radios');
    },
  },
];
