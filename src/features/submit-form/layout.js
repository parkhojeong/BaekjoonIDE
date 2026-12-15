// The submit page's layout around the form:
//  - the problem's menu above the form (제출, 맞힌 사람, 채점 현황 ...) is made shorter, with less
//    space around it
//  - beside the problem panel (open: html.boj-problem-open, set by panel.js) the form has little
//    room: BOJ's fixed page width and its column of labels (문제, 언어, 소스 코드 ...) on the left
//    go, so the form starts at the panel's edge
(() => {
  const { el } = BOJ.dom;
  const form = document.getElementById('submit_form');
  const container = form?.closest('.container');
  container?.classList.add('boj-submit-container');
  container?.querySelector('ul.nav')?.classList.add('boj-problem-menu');
  document.head.append(
    el('style', null, {
      textContent: `
    .boj-submit-container { padding-top: 8px !important; margin-top: 0 !important; }
    .boj-submit-container .boj-problem-menu { margin: 0 0 8px !important; }
    .boj-submit-container .boj-problem-menu > li > a { padding-top: 4px !important; padding-bottom: 4px !important; }
    .boj-submit-container .boj-problem-menu ~ *, .boj-submit-container :has(> .boj-problem-menu) { margin-top: 0 !important; margin-bottom: 0 !important; }
    html.boj-problem-open .boj-submit-container { width: auto !important; max-width: none !important;
      margin: 0 !important; padding-left: 12px !important; padding-right: 16px !important; }
    html.boj-problem-open #submit_form .control-label { display: none !important; }
    html.boj-problem-open #submit_form [class*="col-md-"] { width: 100% !important; float: none !important;
      margin-left: 0 !important; padding-left: 0 !important; padding-right: 0 !important; }
    html.boj-problem-open #submit_form .form-group { margin-left: 0 !important; margin-right: 0 !important; }`,
    }),
  );
})();
