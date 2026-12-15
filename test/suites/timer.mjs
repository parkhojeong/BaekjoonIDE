// timer: the problem timer on the right of the row with Run and 제출. Counting down, pause
// and resume, +5 min, kept across a reload, the notice when time is up, stop.
import { sleep } from '../harness/common.mjs';

const $ = (id) => `document.querySelector('#${id}')`;
const TIME = `${$('boj-timer-time')}.textContent`;
const visible = (id) =>
  `getComputedStyle(${$(id)}).display !== 'none' && ${$(id)}.closest('[style*="display: none"]') === null`;

export default () => [
  {
    name: 'timer',
    async run({ openSubmit, evaluate, evaluateIn, until, shot }) {
      // Change the extension's storage, from its service worker (the page cannot reach it).
      const storage = (code) => evaluateIn('service-worker.js', code);

      await openSubmit(1000);
      await storage(`chrome.storage.local.remove('timer:1000')`);
      if (!(await until(`!!${$('boj-timer')} && ${visible('boj-timer-start')}`, 3000)))
        throw new Error('with no timer, the minutes and Start must show');

      // In the row with Run and 제출, on the right.
      const row = await evaluate(`(() => {
      const t = ${$('boj-timer')}.getBoundingClientRect(), s = ${$('submit_button')}.getBoundingClientRect();
      const actions = ${$('boj-editor-actions')}.getBoundingClientRect();
      return [${$('boj-timer')}.parentElement.id, Math.abs((t.top + t.bottom) / 2 - (s.top + s.bottom) / 2) < 6, actions.right - t.right < 4].join();
    })()`);
      if (row !== 'boj-editor-actions,true,true')
        throw new Error(`the timer must sit on the right of the row with Run and 제출: ${row}`);

      await evaluate(`${$('boj-timer-minutes')}.value = '120'`);
      await shot('timer-idle');

      // Start 2 minutes (typed in).
      await evaluate(`${$('boj-timer-minutes')}.value = '2'; ${$('boj-timer-start')}.click()`);
      if (!(await until(`/^(2:00|1:5\\d)$/.test(${TIME})`, 2000)))
        throw new Error(`the time must count down from 2:00: "${await evaluate(TIME)}"`);
      if (await evaluate(visible('boj-timer-start'))) throw new Error('Start must go while running');
      for (const id of ['boj-timer-pause', 'boj-timer-add', 'boj-timer-restart', 'boj-timer-stop']) {
        if (!(await evaluate(visible(id)))) throw new Error(`${id} must show while running`);
      }
      const first = await evaluate(TIME);
      await sleep(2100);
      if ((await evaluate(TIME)) === first) throw new Error('the time must go down');
      await shot('timer');

      // Pause: it stops; resume: it goes on.
      await evaluate(`${$('boj-timer-pause')}.click()`);
      const paused = await evaluate(TIME);
      if (!(await evaluate(visible('boj-timer-resume'))) || (await evaluate(visible('boj-timer-pause'))))
        throw new Error('a paused timer must offer Resume instead of Pause');
      await sleep(1500);
      if ((await evaluate(TIME)) !== paused) throw new Error('a paused timer must not count');
      await evaluate(`${$('boj-timer-resume')}.click()`);
      if (!(await until(`${TIME} !== ${JSON.stringify(paused)}`, 3000)))
        throw new Error('a resumed timer must count again');

      // +5 min.
      await evaluate(`${$('boj-timer-add')}.click()`);
      if (!/^6:[0-5]\d$/.test(await evaluate(TIME)))
        throw new Error(`+5 must add five minutes: "${await evaluate(TIME)}"`);

      // Kept across a reload; the minutes last used are offered again.
      await openSubmit(1000);
      if (!(await until(`/^6:[0-5]\\d$/.test(${TIME})`, 3000)))
        throw new Error(`the timer must be kept across a reload: "${await evaluate(TIME)}"`);

      // Time is up: a notice, and the time counts on past it, in red.
      await storage(`chrome.storage.local.set({ 'timer:1000': { total: 120000, end: Date.now() - 3000 } })`);
      if (!(await until(`/^-0:0\\d$/.test(${TIME})`, 3000)))
        throw new Error(`the time must count past the end: "${await evaluate(TIME)}"`);
      if (
        !(await until(
          `[...document.querySelectorAll('div')].some((d) => d.textContent.startsWith("Time's up: 2 min"))`,
          3000,
        ))
      )
        throw new Error('a notice must say the time is up');
      if ((await evaluate(`${$('boj-timer-time')}.style.color`)) !== 'rgb(229, 83, 75)')
        throw new Error(`the time past the end must be red: ${await evaluate(`${$('boj-timer-time')}.style.color`)}`);

      // Another problem has no timer, and offers the minutes last started with.
      await openSubmit(1001);
      if (
        !(await until(
          `!!${$('boj-timer')} && ${visible('boj-timer-start')} && ${$('boj-timer-minutes')}.value === '2'`,
          3000,
        ))
      )
        throw new Error(
          `another problem must have no timer and offer 2 min: ${await evaluate(`${$('boj-timer-minutes')}?.value`)}`,
        );

      // Stop.
      await openSubmit(1000);
      await until(visible('boj-timer-stop'), 3000);
      await evaluate(`${$('boj-timer-stop')}.click()`);
      if (!(await until(visible('boj-timer-start'), 2000))) throw new Error('Stop must clear the timer');
      if ((await storage(`chrome.storage.local.get('timer:1000').then((s) => JSON.stringify(s))`)) !== '{}')
        throw new Error('Stop must forget the timer');
    },
  },
];
