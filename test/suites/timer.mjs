// timer: the problem timer in the editor card's header. Counting down, pause and resume,
// kept across a reload, the notice when time is up, stop.
import { sleep } from '../harness/common.mjs';

const BUTTON = `document.querySelector('#boj-timer')`;
const LABEL = `${BUTTON}.querySelector('.boj-panel-label').textContent`;
const MENU = `document.querySelector('#boj-timer-menu')`;
const menuButton = (text) => `[...${MENU}.querySelectorAll('button')].find((b) => b.textContent === ${JSON.stringify(text)})`;

export default () => [{
  name: 'timer',
  async run({ openSubmit, evaluate, evaluateIn, until, shot }) {
    // Change the extension's storage, from its service worker (the page cannot reach it).
    const storage = (code) => evaluateIn('service-worker.js', code);

    await openSubmit(1000);
    await storage(`chrome.storage.local.remove('timer:1000')`);
    if (!await until(`!!${BUTTON} && ${LABEL} === ''`, 3000)) throw new Error('the timer button must show no time when no timer is set');

    // Start 2 minutes from the menu (typed in).
    await evaluate(`${BUTTON}.click()`);
    if (!await evaluate(`${MENU}.style.display === 'block' && /15 min/.test(${MENU}.innerText)`)) throw new Error(`the menu must offer times: ${await evaluate(`${MENU}.innerText`)}`);
    await evaluate(`document.querySelector('#boj-timer-minutes').value = '2'; ${menuButton('Start')}.click()`);
    if (await evaluate(`${MENU}.style.display`) !== 'none') throw new Error('starting must close the menu');
    if (!await until(`/^(2:00|1:5\\d)$/.test(${LABEL})`, 2000)) throw new Error(`the button must count down from 2:00: "${await evaluate(LABEL)}"`);
    const first = await evaluate(LABEL);
    await sleep(2100);
    if (await evaluate(LABEL) === first) throw new Error('the time must go down');
    if (!await evaluate(`document.querySelector('#boj-timer-bar').style.display === 'block'`)) throw new Error('the bar must show');
    await shot('timer');

    // Pause: it stops; resume: it goes on.
    await evaluate(`${BUTTON}.click(); ${menuButton('Pause')}.click()`);
    const paused = await evaluate(LABEL);
    if (!/❚❚/.test(paused)) throw new Error(`a paused timer must say so: "${paused}"`);
    await sleep(1500);
    if (await evaluate(LABEL) !== paused) throw new Error('a paused timer must not count');
    await evaluate(`${menuButton('Resume')}.click()`);
    await sleep(1500);
    if (/❚❚/.test(await evaluate(LABEL)) || await evaluate(LABEL) === paused) throw new Error('a resumed timer must count again');

    // Kept across a reload.
    await openSubmit(1000);
    if (!await until(`/^1:[0-5]\\d$/.test(${LABEL})`, 3000)) throw new Error(`the timer must be kept across a reload: "${await evaluate(LABEL)}"`);

    // Time is up: a notice, and the button counts on past it, in red.
    await storage(`chrome.storage.local.set({ 'timer:1000': { total: 120000, end: Date.now() - 3000 } })`);
    if (!await until(`/^-0:0\\d$/.test(${LABEL})`, 3000)) throw new Error(`the button must count past the end: "${await evaluate(LABEL)}"`);
    if (!await until(`[...document.querySelectorAll('div')].some((d) => d.textContent.startsWith("Time's up: 2 min"))`, 3000)) throw new Error('a notice must say the time is up');
    if (await evaluate(`${BUTTON}.style.color`) !== 'rgb(229, 83, 75)') throw new Error(`the time past the end must be red: ${await evaluate(`${BUTTON}.style.color`)}`);

    // Another problem has no timer.
    await openSubmit(1001);
    if (!await until(`!!${BUTTON} && ${LABEL} === ''`, 3000)) throw new Error('another problem must have no timer');

    // Stop.
    await openSubmit(1000);
    await until(`${LABEL} !== ''`, 3000);
    await evaluate(`${BUTTON}.click(); ${menuButton('Stop')}.click()`);
    if (!await until(`${LABEL} === '' && document.querySelector('#boj-timer-bar').style.display === 'none'`, 2000)) throw new Error('Stop must clear the timer');
    if (await storage(`chrome.storage.local.get('timer:1000').then((s) => JSON.stringify(s))`) !== '{}') throw new Error('Stop must forget the timer');
  },
}];
