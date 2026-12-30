// The 📚 문제집 window (every BOJ page).
import { sleep } from '../harness/common.mjs';

const TOGGLE = `[...document.querySelectorAll('button')].find((b) => b.textContent.includes('문제집'))`;
const button = (text) =>
  `[...document.querySelectorAll('button')].find((b) => b.textContent.includes(${JSON.stringify(text)}))`;

export default () => [
  // A group's workbook names only, without reading the workbooks themselves.
  {
    name: 'workbook/names',
    async run({ navigate, until, evaluate, fake }) {
      await navigate('https://www.acmicpc.net/group/workbook/7'); // registers the group
      if (!(await until(TOGGLE, 15000))) throw new Error('the 📚 문제집 button is missing');
      await sleep(300);
      fake.requested.length = 0;
      await evaluate(`${TOGGLE}.click()`);
      const LINKS = `[...document.querySelectorAll('a[href*="/group/workbook/view/"]')].filter((a) => !a.closest('table'))`;
      if (!(await until(`${LINKS}.length === 2`, 15000)))
        throw new Error('the window must list the two workbook names');
      const names = await evaluate(`${LINKS}.map((a) => a.textContent + ' ' + a.getAttribute('href')).join(' | ')`);
      if (names !== 'Week 1 implementation /group/workbook/view/7/101 | Week 2 graphs /group/workbook/view/7/102')
        throw new Error(`wrong names or links: ${names}`);
      if (!(await evaluate(`document.body.innerText.includes('Test group')`)))
        throw new Error('the group name must be shown');
      await sleep(1500);
      if ([...fake.requested].sort().join() !== '/group/practice/7,/group/workbook/7')
        throw new Error(`only the group's list pages may be requested: ${fake.requested.join(', ')}`);
    },
  },
  // A group's practices (연습): in its section after its workbooks and a "--" line, marked
  // "(연습)", read off its practice list page (kept for an hour). A group without any: no line.
  {
    name: 'workbook/practices',
    async run({ navigate, until, evaluate, fake, shot }) {
      // A group section's rows, as text: its header's title, then each line of its content.
      const ROWS = (name) =>
        `(() => { const head = [...document.querySelectorAll('.boj-wb-title')].find((t) => t.textContent.includes(${JSON.stringify(name)}))?.parentElement;
          return head ? [...head.nextElementSibling.querySelectorAll('a, .boj-wb-practices > div:first-child')].map((n) => n.textContent).join(' | ') : null; })()`;
      const openWindow = async () => {
        await navigate('https://www.acmicpc.net/group/workbook/7');
        if (!(await until(TOGGLE, 15000))) throw new Error('the 📚 문제집 button is missing');
        await sleep(300);
        fake.requested.length = 0;
        await evaluate(`${TOGGLE}.click()`);
      };
      const WANTED = 'Week 1 implementation | Week 2 graphs | -- | Mock test 2 (연습) | Mock test 1 (연습)';
      await openWindow();
      if (!(await until(`${ROWS('Test group')} === ${JSON.stringify(WANTED)}`, 15000)))
        throw new Error(`workbooks, --, then the practices: ${await evaluate(ROWS('Test group'))}`);
      const href = await evaluate(`document.querySelector('a[href*="/group/practice/view/"]').getAttribute('href')`);
      if (href !== '/group/practice/view/7/301') throw new Error(`a practice must link to its page: ${href}`);

      // Group 8, which has no practices: no line.
      await evaluate(
        `(() => { const i = document.querySelector('input[placeholder^="Group number"]'); i.value = '8'; i.form.requestSubmit(); })()`,
      );
      if (!(await until(`${ROWS('Group 8')} !== null`, 5000))) throw new Error('group 8 must be added');
      await sleep(1500);
      if (!fake.requested.includes('/group/practice/8')) throw new Error("group 8's practices must have been read");
      if ((await evaluate(ROWS('Group 8'))) !== '')
        throw new Error(`no practices, no line: ${await evaluate(ROWS('Group 8'))}`);
      await shot('workbook');

      // Next time: from the stored copies (the empty list kept too).
      await openWindow();
      if (!(await until(`${ROWS('Test group')} === ${JSON.stringify(WANTED)}`, 5000)))
        throw new Error('the practices must show again');
      await sleep(1000);
      const read = fake.requested.filter((p) => p.startsWith('/group/practice'));
      if (read.length) throw new Error(`stored lists under an hour old must not be read again: ${read.join(', ')}`);

      await evaluate(
        `[...document.querySelectorAll('.boj-wb-title')].find((t) => t.textContent.includes('Group 8')).parentElement.querySelector('button[title="Remove from the list"]').click()`,
      );
      if (!(await until(`${ROWS('Group 8')} === null`, 5000))) throw new Error('group 8 must be removed');
    },
  },
  // A workbook's own page can be kept as a shortcut, apart from the groups.
  {
    name: 'workbook/shortcut',
    async run({ navigate, until, evaluate, fake }) {
      const SHORTCUTS = `[...document.querySelectorAll('a[href="/workbook/view/1152"]')].map((a) => a.textContent).join()`;
      const openWindow = async (url) => {
        await navigate(url);
        if (!(await until(TOGGLE, 15000))) throw new Error('the 📚 문제집 button is missing');
        await sleep(300);
        await evaluate(`${TOGGLE}.click()`);
        if (!(await until(`document.body.innerText.includes('Shortcuts')`, 5000)))
          throw new Error('the Shortcuts section is missing');
      };
      await openWindow('https://www.acmicpc.net/workbook/view/1152');
      if (await evaluate(SHORTCUTS)) throw new Error('there must be no shortcut before adding one');
      fake.requested.length = 0;
      await evaluate(`${button('＋ Add this workbook: Past exams')}.click()`);
      if (!(await until(`${SHORTCUTS} === 'Past exams'`, 5000)))
        throw new Error(`the name must appear once added: ${await evaluate(SHORTCUTS)}`);
      if (!(await until(`!!${button('✓ Added')}`, 5000))) throw new Error('the button must say "Added" afterwards');
      if (fake.requested.length) throw new Error(`adding must not ask BOJ for anything: ${fake.requested.join(', ')}`);
      // Another page: the shortcut is listed, and there is nothing to add here.
      await openWindow('https://www.acmicpc.net/workbook/top');
      if ((await evaluate(SHORTCUTS)) !== 'Past exams')
        throw new Error('the shortcut must be listed on other pages too');
      if (await evaluate(`!!${button('Add this workbook')}`))
        throw new Error('there must be no add button off a workbook page');
      await evaluate(`${button('✕')}.click()`);
      if (!(await until(`${SHORTCUTS} === ''`, 5000))) throw new Error('✕ must remove it');
    },
  },
];
