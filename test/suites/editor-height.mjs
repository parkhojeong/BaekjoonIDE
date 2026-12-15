// editor-height: dragging the status line under the editor sets the editor's height; it is
// kept across a reload (and for other problems). Until then, and after a double-click, it is
// half the window's height.
import { sleep } from '../harness/common.mjs';

const STATUS = `document.querySelector('#boj-editor-status')`;
const EDITOR = `document.querySelector('.CodeMirror')`;

export default () => [
  {
    name: 'editor-height',
    async run({ openSubmit, evaluate, evaluateIn, until, send }) {
      const storage = (code) => evaluateIn('service-worker.js', code);
      await openSubmit(1000);
      await storage(`chrome.storage.local.remove('editorHeight')`);
      await openSubmit(1000);
      if (!(await until(`!!${STATUS} && ${STATUS}.previousElementSibling === ${EDITOR}`, 3000)))
        throw new Error('the status line must be under the editor');

      const height = () => evaluate(`Math.round(${EDITOR}.getBoundingClientRect().height)`);
      // CodeMirror sized itself again: its scroller fills the new height.
      const fitted = () =>
        evaluate(
          `Math.abs(${EDITOR}.CodeMirror.getScrollInfo().clientHeight - ${EDITOR}.getBoundingClientRect().height) < 30`,
        );
      const original = await height();
      const half = await evaluate('Math.round(innerHeight / 2)');
      if (Math.abs(original - half) > 2)
        throw new Error(`the editor must start at half the window (${half}): ${original}`);
      const mouse = (type, x, y, clickCount = 1) =>
        send('Input.dispatchMouseEvent', {
          type,
          x,
          y,
          button: 'left',
          buttons: type === 'mouseReleased' ? 0 : 1,
          clickCount,
        });
      const dragBy = async (dy) => {
        await evaluate(`${STATUS}.scrollIntoView({ block: 'center' })`);
        const r = JSON.parse(await evaluate(`JSON.stringify(${STATUS}.getBoundingClientRect())`));
        const x = r.left + 40,
          y = r.top + r.height / 2;
        await mouse('mouseMoved', x, y);
        await mouse('mousePressed', x, y);
        for (let i = 1; i <= 6; i++) await mouse('mouseMoved', x, y + (dy * i) / 6);
        await sleep(50);
        await mouse('mouseReleased', x, y + dy);
        await sleep(150);
      };

      await dragBy(-120);
      const taller = original - 120;
      if (Math.abs((await height()) - Math.max(120, taller)) > 3)
        throw new Error(`dragging up 120px must shrink the editor from ${original}: ${await height()}`);
      await dragBy(300);
      const dragged = await height();
      if (Math.abs(dragged - (Math.max(120, taller) + 300)) > 3)
        throw new Error(`dragging down 300px must grow the editor: ${dragged}`);
      if (!(await fitted())) throw new Error('CodeMirror must fit the new height');
      if ((await storage(`chrome.storage.local.get('editorHeight').then((s) => s.editorHeight)`)) !== dragged)
        throw new Error('the height must be kept');

      // Kept for another problem, after a reload.
      await openSubmit(1001);
      if (!(await until(`Math.round(${EDITOR}?.getBoundingClientRect().height) === ${dragged}`, 3000)))
        throw new Error(`another problem must open at the kept height ${dragged}: ${await height()}`);
      if (!(await fitted())) throw new Error('CodeMirror must fit the kept height');

      // A double-click: the page's own height, nothing kept.
      await evaluate(`${STATUS}.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))`);
      if (!(await until(`Math.round(${EDITOR}.getBoundingClientRect().height) === ${original}`, 2000)))
        throw new Error(`a double-click must give back half the window, ${original}: ${await height()}`);
      if (await storage(`chrome.storage.local.get('editorHeight').then((s) => 'editorHeight' in s)`))
        throw new Error('a double-click must forget the height');
    },
  },
];
