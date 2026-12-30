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
      if (fake.requested.join() !== '/group/workbook/7')
        throw new Error(`only the group's list page may be requested: ${fake.requested.join(', ')}`);
    },
  },
  // A group's practices (연습): a section of their own, folded at first (BOJ is not asked);
  // opened, the names are read off the group's practice list page, and it stays open.
  {
    name: 'workbook/practices',
    async run({ navigate, until, evaluate, fake }) {
      const HEAD = `[...document.querySelectorAll('.boj-wb-title')].find((t) => t.textContent.includes('연습'))`;
      const LINKS = `[...document.querySelectorAll('a[href*="/group/practice/view/"]')]`;
      const openWindow = async () => {
        await navigate('https://www.acmicpc.net/group/workbook/7');
        if (!(await until(TOGGLE, 15000))) throw new Error('the 📚 문제집 button is missing');
        await sleep(300);
        fake.requested.length = 0;
        await evaluate(`${TOGGLE}.click()`);
        if (!(await until(`!!${HEAD}`, 5000))) throw new Error('the group must have a 연습 section');
      };
      await openWindow();
      if ((await evaluate(`${HEAD}.textContent`)) !== '🏁 Test group · 연습')
        throw new Error(`the section's title: ${await evaluate(`${HEAD}.textContent`)}`);
      await sleep(800);
      if ((await evaluate(`${LINKS}.length`)) !== 0 || fake.requested.includes('/group/practice/7'))
        throw new Error('folded at first: no practices read');

      await evaluate(`${HEAD}.click()`);
      if (!(await until(`${LINKS}.length === 2`, 15000))) throw new Error('opened, it must list the two practices');
      const names = await evaluate(`${LINKS}.map((a) => a.textContent + ' ' + a.getAttribute('href')).join(' | ')`);
      if (names !== 'Mock test 2 /group/practice/view/7/301 | Mock test 1 /group/practice/view/7/300')
        throw new Error(`wrong names or links: ${names}`);
      if (fake.requested.filter((p) => p.startsWith('/group/practice')).join() !== '/group/practice/7')
        throw new Error(`only the practice list page may be read: ${fake.requested.join(', ')}`);

      // Next time: open from the start, from the stored copy.
      await openWindow();
      if (!(await until(`${LINKS}.length === 2`, 5000))) throw new Error('it must stay open with the practices');
      await sleep(800);
      if (fake.requested.includes('/group/practice/7')) throw new Error('a fresh stored copy must not be read again');
      await evaluate(`${HEAD}.click()`); // fold it again for the other tests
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
