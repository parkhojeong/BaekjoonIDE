// problem/notes: the Notes tab of the problem panel. An Excalidraw sketch (an extension page
// in an iframe) and text, saved per problem.
import { sleep } from '../harness/common.mjs';

const TAB = (label) =>
  `[...document.querySelectorAll('#boj-problem-tabs button')].find((b) => b.textContent === ${JSON.stringify(label)})`;
const FRAME = `document.querySelector('#boj-sketch')`;
const TEXT = `document.querySelector('#boj-notes-text')`;
const STATUS = `document.querySelector('#boj-notes-status')`;
const SKETCH = 'notes/sketch.html';
const NOTE = 'dp[i] = min(dp[i-1], dp[i-2]) + 1';

const WIDE = { width: 1800, height: 1000, deviceScaleFactor: 1, mobile: false };

export default () => [
  {
    name: 'problem/notes',
    async run(ctx) {
      // Wide enough that the panel (45% of it) gets Excalidraw's desktop layout, not the phone one.
      await ctx.send('Emulation.setDeviceMetricsOverride', WIDE);
      await ctx.send('Emulation.setFocusEmulationEnabled', { enabled: true });
      try {
        await steps(ctx);
      } finally {
        await ctx.send('Emulation.clearDeviceMetricsOverride');
        await ctx.send('Emulation.setFocusEmulationEnabled', { enabled: false });
      }
    },
  },
];

async function steps({ openSubmit, send, evaluate, evaluateIn, until, shot }) {
  // In the sketch's own page.
  const inSketch = (expression) => evaluateIn(SKETCH, expression);
  const elements = async () => JSON.parse(await inSketch(`JSON.stringify(sketchElements().map((e) => e.type))`));
  // The shapes in the sketch, once they are these (Excalidraw takes a moment), or as they are after 3 s.
  const shapes = async (expected) => {
    let now;
    for (const end = Date.now() + 3000; (now = (await elements()).join()) !== expected && Date.now() < end;)
      await sleep(100);
    return now;
  };
  const openNotes = async (n) => {
    await openSubmit(n);
    await evaluate(`${TAB('Notes')}.click()`);
    if (!(await until(`!!${FRAME} && ${FRAME}.getBoundingClientRect().height > 100`, 10000)))
      throw new Error('the Notes tab must show the sketch');
    for (const end = Date.now() + 20000; ; await sleep(200)) {
      try {
        if (
          await inSketch(
            `!!window.sketchAPI && !sketchAPI.getAppState().isLoading && !!document.querySelector('.excalidraw canvas')`,
          )
        )
          break;
      } catch {}
      if (Date.now() > end) throw new Error('Excalidraw must load in the sketch');
    }
    await sleep(300);
  };
  const frameRect = async () => JSON.parse(await evaluate(`JSON.stringify(${FRAME}.getBoundingClientRect())`));
  const mouse = (type, x, y) =>
    send('Input.dispatchMouseEvent', {
      type,
      x,
      y,
      button: 'left',
      buttons: type === 'mouseReleased' ? 0 : 1,
      clickCount: 1,
    });
  // Drag across the sketch with a tool, from (x1, y1) to (x2, y2) of the frame (clear of
  // Excalidraw's panels on the left and at the top).
  const drag = async (tool, x1, y1, x2, y2) => {
    const r = await frameRect();
    // The tool's button in Excalidraw's toolbar.
    const button = JSON.parse(
      await inSketch(
        `JSON.stringify(document.querySelector('[data-testid="toolbar-${tool}"]').getBoundingClientRect())`,
      ),
    );
    await mouse('mouseMoved', r.left + button.x + button.width / 2, r.top + button.y + button.height / 2);
    await mouse('mousePressed', r.left + button.x + button.width / 2, r.top + button.y + button.height / 2);
    await mouse('mouseReleased', r.left + button.x + button.width / 2, r.top + button.y + button.height / 2);
    if ((await inSketch('sketchAPI.getAppState().activeTool.type')) !== tool)
      throw new Error(`the ${tool} tool must be picked`);
    await sleep(200); // Excalidraw switching tools
    await mouse('mouseMoved', r.left + x1, r.top + y1);
    await mouse('mousePressed', r.left + x1, r.top + y1);
    for (let i = 1; i <= 8; i++)
      await mouse('mouseMoved', r.left + x1 + ((x2 - x1) * i) / 8, r.top + y1 + ((y2 - y1) * i) / 8);
    await mouse('mouseReleased', r.left + x2, r.top + y2);
    await sleep(200);
  };
  const saved = async () => {
    await sleep(100);
    if (!(await until(`/^Saved/.test(${STATUS}.textContent)`, 5000)))
      throw new Error(`the notes must be saved: "${await evaluate(`${STATUS}.textContent`)}"`);
  };

  await openNotes(1000);
  if ((await frameRect()).width < 730)
    throw new Error(`the sketch is too narrow for the test: ${(await frameRect()).width}px`);
  if (await evaluate(`document.querySelector('#boj-problem-panel h2').offsetParent !== null`))
    throw new Error('the Notes tab must hide the problem');
  // Start empty (a run before may have left notes).
  await inSketch(`sketchAPI.updateScene({ elements: [] })`);
  await evaluate(`${TEXT}.value = ''; ${TEXT}.dispatchEvent(new Event('input'))`);

  await drag('rectangle', 320, 120, 460, 200);
  await drag('freedraw', 500, 140, 620, 220);
  const drawn = await shapes('rectangle,freedraw');
  if (drawn !== 'rectangle,freedraw') throw new Error(`a rectangle and a line must be drawn: ${drawn}`);

  await evaluate(`${TEXT}.focus()`);
  await send('Input.insertText', { text: NOTE });
  await saved();
  await sleep(700); // the sketch's own save
  await shot('notes');
  await send('Emulation.setDeviceMetricsOverride', WIDE); // shot() put the window back

  // Opened again: the same sketch and text.
  await openNotes(1000);
  const kept = await shapes('rectangle,freedraw');
  if (kept !== 'rectangle,freedraw') throw new Error(`the sketch must be kept: ${kept}`);
  if ((await evaluate(`${TEXT}.value`)) !== NOTE)
    throw new Error(`the text must be kept: "${await evaluate(`${TEXT}.value`)}"`);

  // Excalidraw's own keys work in the sketch: ⌘Z / Ctrl+Z undoes the last shape.
  await drag('ellipse', 340, 260, 440, 330);
  if ((await shapes('rectangle,freedraw,ellipse')) !== 'rectangle,freedraw,ellipse')
    throw new Error('an ellipse must be drawn');
  const mac = await evaluate(`/Mac/.test(navigator.platform)`);
  for (const type of ['rawKeyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      type,
      key: 'z',
      code: 'KeyZ',
      windowsVirtualKeyCode: 90,
      modifiers: mac ? 4 : 2,
    });
  }
  const undone = await shapes('rectangle,freedraw');
  if (undone !== 'rectangle,freedraw') throw new Error(`⌘Z / Ctrl+Z must undo the ellipse: ${undone}`);

  // Nothing outside the extension is asked for (fonts and code are its own files).
  const outside = JSON.parse(
    await inSketch(
      `JSON.stringify(performance.getEntriesByType('resource').map((e) => e.name).filter((u) => !u.startsWith(location.origin) && !/^(data|blob):/.test(u)))`,
    ),
  );
  if (outside.length)
    throw new Error(`the sketch must not ask for anything outside the extension: ${outside.join(', ')}`);

  // Another problem has notes of its own.
  await openNotes(1001);
  if ((await evaluate(`${TEXT}.value`)) !== '' || (await shapes('')) !== '')
    throw new Error('another problem must start with empty notes');
  await evaluate(`${TAB('Problem')}.click()`);
}
