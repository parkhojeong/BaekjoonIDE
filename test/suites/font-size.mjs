// font-size: A− and A+ in the editor card's header change the editor's font size a pixel at a
// time; CodeMirror measures its lines again; the size is kept for other problems; 10–28px.
const CM = `document.querySelector('.CodeMirror')`;
const button = (label) =>
  `[...document.querySelectorAll('#boj-panel-code-buttons button')].find((b) => b.textContent.trim() === '${label}')`;

export default () => [
  {
    name: 'font-size',
    async run({ openSubmit, evaluate, evaluateIn, until }) {
      const storage = (code) => evaluateIn('service-worker.js', code);
      await openSubmit(1000);
      await storage(`chrome.storage.local.remove('editorFontSize')`);
      await openSubmit(1000);
      if (!(await until(`!!${CM} && !!${button('A+')}`, 3000))) throw new Error('A− and A+ must show');

      const size = () => evaluate(`Math.round(parseFloat(getComputedStyle(${CM}).fontSize))`);
      // CodeMirror's own line height follows the font.
      const lineHeight = () => evaluate(`Math.round(${CM}.CodeMirror.defaultTextHeight())`);
      const start = await size();
      const startLine = await lineHeight();

      for (let i = 0; i < 4; i++) await evaluate(`${button('A+')}.click()`);
      if ((await size()) !== start + 4) throw new Error(`4 × A+ must make it ${start + 4}px: ${await size()}`);
      if (!(await until(`Math.round(${CM}.CodeMirror.defaultTextHeight()) > ${startLine}`, 2000)))
        throw new Error(`CodeMirror must measure the larger text: ${await lineHeight()} (was ${startLine})`);
      await evaluate(`${button('A−')}.click()`);
      if ((await size()) !== start + 3) throw new Error(`A− must take a pixel off: ${await size()}`);
      if ((await storage(`chrome.storage.local.get('editorFontSize').then((s) => s.editorFontSize)`)) !== start + 3)
        throw new Error('the size must be kept');

      // Kept for another problem.
      await openSubmit(1001);
      if (!(await until(`!!${CM} && Math.round(parseFloat(getComputedStyle(${CM}).fontSize)) === ${start + 3}`, 3000)))
        throw new Error(`another problem must open at ${start + 3}px: ${await size()}`);

      // Limits.
      for (let i = 0; i < 40; i++) await evaluate(`${button('A−')}.click()`);
      if ((await size()) !== 10) throw new Error(`the smallest is 10px: ${await size()}`);
      for (let i = 0; i < 40; i++) await evaluate(`${button('A+')}.click()`);
      if ((await size()) !== 28) throw new Error(`the largest is 28px: ${await size()}`);

      await storage(`chrome.storage.local.remove('editorFontSize')`);
    },
  },
];
