// problem/submissions: the Submissions tab of the problem panel. My submissions from BOJ's
// status page, followed while the newest is being judged.
import { sleep } from '../harness/common.mjs';

const VIEW = `document.querySelector('#boj-submissions')`;

export default () => [
  {
    name: 'problem/submissions',
    async run({ navigate, until, evaluate, shot, fake }) {
      // Back on the submit page right after submitting: the newest is still being judged.
      fake.statusQueue.push('judging', 'judging', 'ac');
      await navigate('https://www.acmicpc.net/submit/998');
      if (!(await until(`!!${VIEW} && ${VIEW}.style.display !== 'none' && /채점 중/.test(${VIEW}.innerText)`, 30000)))
        throw new Error(
          `the Submissions tab must open with the submission being judged: ${await evaluate(`${VIEW}?.innerText`)}`,
        );
      if (
        !(await until(
          `/778\\s+맞았습니다!!\\s+2020 KB\\s+4 ms\\s+C\\+\\+17[\\s\\S]*777\\s+틀렸습니다/.test(${VIEW}.innerText)`,
          10000,
        ))
      )
        throw new Error(`the verdict must follow: ${await evaluate(`${VIEW}.innerText`)}`);
      await shot('submissions');
      const reads = () => fake.requested.filter((p) => p === '/status').length;
      const before = reads();
      await sleep(5000);
      if (reads() !== before) throw new Error('reading must stop once judged');
      // A wrong answer after judging got to 73%: the percent stays next to it.
      fake.statusQueue.length = 0;
      fake.statusQueue.push('judging:40', 'judging:73', 'wa');
      await evaluate(`document.querySelector('#boj-submissions button[title="Read again"]').click()`);
      if (!(await until(`/778\\s+틀렸습니다 \\(73%\\)/.test(${VIEW}.innerText)`, 15000)))
        throw new Error(
          `the last percent judged must show next to a wrong answer: ${await evaluate(`${VIEW}.innerText`)}`,
        );
      if ((await evaluate(`${VIEW}.querySelectorAll('.boj-last-percent').length`)) !== 1)
        throw new Error('only the submission followed while judged has a percent');

      // A runtime error says what it means.
      fake.statusQueue.length = 0;
      fake.statusQueue.push('rte:OutOfBounds');
      await evaluate(`document.querySelector('#boj-submissions button[title="Read again"]').click()`);
      if (
        !(await until(
          `/런타임 에러 \\(OutOfBounds\\)[\\s\\S]*An index outside an array or container/.test(${VIEW}.innerText)`,
          5000,
        ))
      )
        throw new Error(`a runtime error must be explained: ${await evaluate(`${VIEW}.innerText`)}`);
      await shot('submissions-rte');

      // The Problem tab shows the problem again.
      await evaluate(
        `[...document.querySelectorAll('#boj-problem-tabs button')].find((b) => b.textContent === 'Problem').click()`,
      );
      if (
        !(await evaluate(
          `${VIEW}.style.display === 'none' && !!document.querySelector('#boj-problem-panel h2').offsetParent`,
        ))
      )
        throw new Error('the Problem tab must show the problem');
    },
  },
];
