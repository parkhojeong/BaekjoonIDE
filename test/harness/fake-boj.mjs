// The fake BOJ pages the browser is given instead of acmicpc.net:
//   /submit/<n>, /problem/<n>   the n-th case (from 1000); 999: no examples; 998: the warm case
//   /status                     my submissions (채점 현황); a test can queue verdicts (statusQueue)
//   /group/workbook/7, /group/practice/7, /workbook/view/1152, /workbook/top   for the workbook tests
import { join } from 'node:path';
import { LANGUAGES, ROOT, WARM_DIR, read } from './common.mjs';

const escapeHtml = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
// The submit page gets a real CodeMirror 5 editor (test/third_party/codemirror), as on BOJ.
const vendored = (file) => read(ROOT, 'test', 'third_party', 'codemirror', file).replaceAll('</script', '<\\/script');

// As on BOJ, the editor is inside the submit <form> (Bootstrap's form-horizontal: a fixed
// page width, a column of labels on the left); every submit attempt is counted (and
// stopped) so a test can tell that none of the extension's buttons sends the code.
const SUBMIT = `<!doctype html><html><head><meta charset="utf-8"><title>Submit</title><style>${vendored('codemirror.css')}</style></head><body>
<script>window.submits = 0; document.addEventListener('submit', (e) => { window.submits++; e.preventDefault(); }, true);</script>
<a class="username" href="/user/me">me</a>
<div class="container content" style="width: 1170px; margin: 0 auto; padding: 40px 15px 0">
<div class="row"><div class="col-md-12" style="margin-bottom: 20px"><ul class="nav nav-pills problem-menu" style="list-style: none; display: flow-root; margin: 0 0 20px; padding: 0">
${['1000번', '제출', '맞힌 사람', '채점 현황', '내 제출', '질문 게시판'].map((t) => `<li style="float: left"><a href="#" style="display: block; padding: 10px 15px">${t}</a></li>`).join('')}
</ul></div></div>
<form id="submit_form" class="form-horizontal" method="post" action="/submit/0">
<div class="form-group" style="display: flow-root"><label class="col-md-2 control-label" style="float: left; width: 16.6%">문제</label>
<div class="col-md-10" style="float: left; width: 83.3%">1000</div></div>
<div class="form-group" style="display: flow-root"><label class="col-md-2 control-label" style="float: left; width: 16.6%" for="language">언어</label>
<div class="col-md-10" style="float: left; width: 83.3%"><select id="language" name="language">${Object.values(
  LANGUAGES,
)
  .map((l) => `<option>${l}</option>`)
  .join('')}</select></div></div>
<div class="form-group" id="code-open-row" style="display: flow-root"><label class="col-md-2 control-label" style="float: left; width: 16.6%">소스 코드 공개</label>
<div class="col-md-10" style="float: left; width: 83.3%">
<div class="radio"><label><input type="radio" name="code_open" value="open" checked> 공개</label></div>
<div class="radio"><label><input type="radio" name="code_open" value="close"> 비공개</label></div>
<div class="radio"><label><input type="radio" name="code_open" value="onlyaccepted"> 맞았을 때만 공개</label></div>
</div></div>
<div class="form-group" style="display: flow-root"><label class="col-md-2 control-label" style="float: left; width: 16.6%">소스 코드</label>
<div class="col-md-10" style="float: left; width: 83.3%"><textarea id="source" name="source"></textarea></div></div>
<div class="form-group" style="display: flow-root"><div class="col-md-offset-2 col-md-10" style="margin-left: 16.6%">
<button type="submit" id="submit_button">제출</button></div></div>
</form>
</div>
<script>${vendored('codemirror.js')}</script>
<script>${vendored('clike.js')}</script>
<script>CodeMirror.fromTextArea(document.getElementById('source'), { mode: 'text/x-c++src', lineNumbers: true, indentUnit: 4,
  // As on BOJ (thought to be): Tab types spaces in place of the selection.
  extraKeys: { Tab: (cm) => cm.replaceSelection(' '.repeat(cm.getOption('indentUnit'))) } });</script>
</body></html>`;

const problemPage = (c) => `<!doctype html><html><head><meta charset="utf-8"></head><body>
<span id="problem_title">${c.name}</span>
<table id="problem-info"><tr><td>2 s</td><td>128 MB</td></tr></table>
<div id="problem-body">
<section id="description" class="problem-section"><div id="problem_description"><p>${c.name}</p></div></section>
${c.examples.map((e, i) => `<pre id="sample-input-${i + 1}">${escapeHtml(e.input)}</pre><pre id="sample-output-${i + 1}">${escapeHtml(e.output)}</pre>`).join('\n')}
</div><script>var problem_lang = 0;</script></body></html>`;

const WARM_CASE = {
  name: 'warm',
  examples: [1, 2].map((n) => ({ input: read(WARM_DIR, `${n}.in`), output: read(WARM_DIR, `${n}.out`) })),
};

// A group's workbook list page, for the workbook/names test.
const GROUP_PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Group</title></head><body>
<div class="container"><div class="page-header"><h1>Test group</h1></div>
<table><tr><td><a href="/group/workbook/view/7/101">Week 1 implementation</a></td></tr>
<tr><td><a href="/group/workbook/view/7/102">Week 2 graphs</a></td></tr></table></div></body></html>`;
// A group's practice list page (연습), for the workbook/practices test.
const PRACTICE_PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Group</title></head><body>
<div class="container"><div class="page-header"><h1>Test group</h1></div>
<table><tr><td><a href="/group/practice/view/7/301">Mock test 2</a></td><td>2026-12-28</td></tr>
<tr><td><a href="/group/practice/view/7/300">Mock test 1</a></td><td>2026-12-21</td></tr></table></div></body></html>`;
// A public workbook's page (the heading as BOJ writes it), for the workbook/shortcut test.
const WORKBOOK_PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Workbook: Past exams (baekjoon)</title></head><body>
<div class="container"><div class="page-header"><h1><span>Past exams</span><span class="problem-label"></span></h1></div>
<table><tr><td>13460</td><td><a href="/problem/13460">Marble Escape 2</a></td></tr></table></div></body></html>`;

// BOJ's status page (채점 현황) with my submissions, as BOJ writes it.
const statusRow = (
  id,
  cls,
  color,
  verdict,
  memory,
  time,
) => `<tr id="solution-${id}"><td>${id}</td><td><a href="/user/me">me</a></td><td><a href="/problem/998">998</a></td>
<td class="result"><span class="result-text ${cls}"><span style="color:${color}">${verdict}</span></span></td>
<td class="memory">${memory}</td><td class="time">${time}</td><td>C++17</td><td>120 B</td><td><a class="real-time-update" title="2026-12-15 10:00:00">1분 전</a></td></tr>`;

// cases: readCases() (common.mjs).
// -> { respond(url), requested (paths asked for), statusQueue (verdicts for the newest
//    submission: each read of /status takes the next, the last one stays; see statusPage) }
export function createFakeBoj(cases) {
  const requested = [];
  const statusQueue = [];
  function statusPage() {
    const newest = statusQueue.length > 1 ? statusQueue.shift() : (statusQueue[0] ?? 'ac');
    // 'judging' (50%), 'judging:<percent>', 'wa', 'rte:<kind>' or 'ac'
    const [kind, arg] = newest.split(':');
    const row =
      kind === 'judging'
        ? statusRow(778, 'result-judging', '#e67e22', `채점 중 (${arg ?? 50}%)`, '', '')
        : kind === 'wa'
          ? statusRow(778, 'result-wa', '#dd4124', '틀렸습니다', '', '')
          : kind === 'rte'
            ? statusRow(778, 'result-rte', '#5f4b8b', `<a href="/help/rte/${arg}">런타임 에러 (${arg})</a>`, '', '')
            : statusRow(778, 'result-ac', '#009874', '맞았습니다!!', '2020', '4');
    return `<!doctype html><html><head><meta charset="utf-8"></head><body><table id="status-table"><thead><tr><th>제출 번호</th></tr></thead><tbody>
${row}${statusRow(777, 'result-wa', '#dd4124', '틀렸습니다', '', '')}</tbody></table></body></html>`;
  }
  function respond(url) {
    const path = new URL(url).pathname;
    requested.push(path);
    if (path === '/group/workbook/7') return GROUP_PAGE;
    if (path === '/group/practice/7') return PRACTICE_PAGE;
    // Group 8 has no practices.
    if (path === '/group/practice/8') return PRACTICE_PAGE.replace(/<table>[\s\S]*<\/table>/, '<table></table>');
    if (path === '/workbook/view/1152') return WORKBOOK_PAGE;
    if (path === '/status') return statusPage();
    if (path === '/workbook/top') return '<!doctype html><html><body><h1>Workbooks</h1></body></html>';
    const m = /^\/(submit|problem)\/(\d+)$/.exec(path);
    const c =
      m &&
      (cases[m[2] - 1000] ??
        (m[2] === '999' ? { name: 'completion', examples: [] } : m[2] === '998' ? WARM_CASE : null));
    return c ? (m[1] === 'submit' ? SUBMIT : problemPage(c)) : null;
  }
  return { respond, requested, statusQueue };
}
