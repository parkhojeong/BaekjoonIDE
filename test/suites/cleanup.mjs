// cleanup/windows-closed: closing the last window lets go of the loaded runtimes; they load
// again when needed. Runs last: it closes the page the other tests use.
import { WARM_DIR, read, sleep } from '../harness/common.mjs';

export default () => [
  {
    name: 'cleanup/windows-closed',
    async run({ openSubmit, run, targets, closeAllWindows, newWindow }) {
      const offscreenOpen = async () => (await targets()).some((t) => t.url.includes('/src/runtimes/offscreen.html'));
      const waitFor = async (check, ms) => {
        for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await check()) return true;
        return false;
      };
      const solution = { file: 'main.py', code: read(WARM_DIR, 'main.py') };
      await openSubmit(998);
      if (!(await run(solution)).startsWith('Accepted')) throw new Error('the run before closing failed');
      if (!(await offscreenOpen())) throw new Error('the runtime (offscreen document) must be up after a run');
      await closeAllWindows();
      if (!(await waitFor(async () => !(await offscreenOpen()), 10000)))
        throw new Error('the runtime is still up after every window was closed');
      // A new window: everything works again.
      await newWindow();
      await openSubmit(998);
      const again = await run(solution);
      if (!again.startsWith('Accepted'))
        throw new Error(`the run in the reopened window failed: ${again.slice(0, 120)}`);
      if (!(await offscreenOpen())) throw new Error('the runtime must come back on the next run');
    },
  },
];
