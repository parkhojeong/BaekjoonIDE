// End-to-end tests: loads the extension in headless Chromium, serves fake BOJ pages (nothing
// reaches acmicpc.net) and uses the extension as a user would.
//
//   node test/run.mjs [filter]      only the tests whose name contains filter, e.g. "bfs",
//                                   "Main.java", "completion", "editor", "workbook", "frame"
//
//   test/harness/   the browser (browser.mjs), the fake BOJ pages (fake-boj.mjs), working with
//                   the submit page (page.mjs), shared paths and cases (common.mjs)
//   test/suites/    the tests: each file exports () => [{ name, run(ctx) }]. run throws to
//                   fail (its message is shown) and may return a note shown instead of the time.
//                   ctx: the browser's, page.mjs's and { fake } (fake-boj.mjs) tools.
//
// Needs Node 22+ and a Chromium that can load unpacked extensions (branded Chrome cannot):
// set CHROME_PATH, or install one with `npx playwright install chromium`.
// EXTENSION_DIR: test another copy of the extension, e.g. an unpacked store package.
import { ROOT, readCases } from './harness/common.mjs';
import { startBrowser } from './harness/browser.mjs';
import { createFakeBoj } from './harness/fake-boj.mjs';
import { pageTools } from './harness/page.mjs';
import examples from './suites/examples.mjs';
import warm from './suites/warm.mjs';
import completions from './suites/completions.mjs';
import editor from './suites/editor.mjs';
import workbook from './suites/workbook.mjs';
import frame from './suites/frame.mjs';
import submissions from './suites/submissions.mjs';
import notes from './suites/notes.mjs';
import timer from './suites/timer.mjs';
import codeOpen from './suites/code-open.mjs';
import editorHeight from './suites/editor-height.mjs';
import fontSize from './suites/font-size.mjs';
import indent from './suites/indent.mjs';
import cleanup from './suites/cleanup.mjs';

// In this order; cleanup last (it closes the windows).
const SUITES = [
  examples,
  warm,
  completions,
  editor,
  workbook,
  frame,
  submissions,
  notes,
  timer,
  codeOpen,
  editorHeight,
  fontSize,
  indent,
  cleanup,
];

const filter = process.argv[2] ?? '';
const cases = readCases();
const tests = SUITES.flatMap((suite) => suite({ cases })).filter((t) => t.name.includes(filter));
if (!tests.length) {
  console.error(`No test matches "${filter}".`);
  process.exit(1);
}

const fake = createFakeBoj(cases);
let browser;
try {
  browser = await startBrowser({ extension: process.env.EXTENSION_DIR ?? ROOT, respond: fake.respond });
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
const ctx = { ...browser, ...pageTools(browser), fake };

let failed = 0;
for (const test of tests) {
  const started = Date.now();
  let note;
  let problem = null;
  try {
    note = await test.run(ctx);
  } catch (e) {
    problem = e.message;
  }
  console.log(`${problem ? '✗' : '✓'} ${test.name} (${note ?? `${((Date.now() - started) / 1000).toFixed(1)}s`})`);
  if (problem) {
    failed++;
    console.log(
      problem
        .split('\n')
        .map((l) => `    ${l}`)
        .join('\n'),
    );
  }
}
console.log(`\n${tests.length - failed} / ${tests.length} passed`);
browser.close();
process.exit(failed ? 1 : 0);
