// warm/<file>: the runtimes stay loaded. Run, wait for the spares to load, run again: the
// reruns must never show the "Loading the runtime" message.
import { WARM_DIR, read, sleep } from '../harness/common.mjs';
import { RESULT } from '../harness/page.mjs';

export default () =>
  ['main.cpp', 'main.py', 'Main.java'].map((file) => ({
    name: `warm/${file}`,
    async run({ openSubmit, run, evaluate }) {
      await openSubmit(998, { reuse: true });
      await evaluate(`window.watchingLoading || (window.watchingLoading = true, new MutationObserver(() => {
      if (/Loading the runtime/.test(${RESULT}.innerText)) window.sawLoading = ${RESULT}.innerText.slice(0, 80);
    }).observe(document.body, { childList: true, subtree: true, characterData: true }))`);
      const solution = { file, code: read(WARM_DIR, file) };
      const first = await run(solution);
      await sleep(8000); // spares load in the background
      await evaluate('window.sawLoading = false');
      const times = [];
      for (let i = 0; i < 2; i++) {
        const started = Date.now();
        await run(solution);
        times.push(Date.now() - started);
        await sleep(8000);
      }
      const sawLoading = await evaluate('window.sawLoading');
      const correct = (await evaluate(`${RESULT}.innerText`)).startsWith('Accepted');
      if (!first.startsWith('Accepted')) throw new Error(`the first run failed: ${first.slice(0, 120)}`);
      if (sawLoading) throw new Error(`the "Loading the runtime" message appeared on a rerun: ${sawLoading}`);
      if (!correct) throw new Error('the examples were not solved');
      return `rerun: ${times.map((t) => `${(t / 1000).toFixed(1)}s`).join(', ')}`;
    },
  }));
