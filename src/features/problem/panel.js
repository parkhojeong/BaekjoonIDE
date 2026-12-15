// Problem panel: shows the problem on the left side of the submit page, and in its other
// tabs my submissions to it (submissions.js) and my notes on it (notes.js).
//
// BOJ sends X-Frame-Options: DENY, so an iframe stays blank. The problem page is fetched
// instead, or taken from the copy stored when it was visited (problem.js), and its body
// copied into a side panel.
(async () => {
  if (!BOJ.problem.valid) return;
  const { el } = BOJ.dom;
  const { id } = BOJ.problem;
  // Width of the panel in vw: dragging the line between the panel and the page changes it
  // (kept in chrome.storage.local "problemPanelWidth"); a double click puts it back.
  const DEFAULT_WIDTH = 45;
  let width = DEFAULT_WIDTH;
  const W = () => `${width}vw`;

  const panel = el(
    'div',
    {
      position: 'fixed',
      top: 0,
      left: 0,
      width: W(),
      height: '100vh',
      overflowY: 'auto',
      boxSizing: 'border-box',
      padding: '16px 20px',
      borderRight: '1px solid #ccc',
      background: '#fff',
      zIndex: 99999,
    },
    { id: 'boj-problem-panel' },
  );

  // Tabs: the problem, my submissions to it, my notes. The row stays at the top while scrolling,
  // clear of the toggle button.
  const tabRow = el(
    'div',
    {
      position: 'sticky',
      top: '-16px',
      zIndex: 1,
      display: 'flex',
      gap: '2px',
      margin: '-16px -20px 10px',
      padding: '10px 130px 6px 16px',
      background: '#fff',
      borderBottom: '1px solid #eee',
    },
    { id: 'boj-problem-tabs' },
  );
  const problemView = el('div', null, { textContent: 'Loading the problem…' });
  const submissionsView = el('div', { display: 'none' }, { id: 'boj-submissions' });
  const notesView = el('div', { display: 'none' }, { id: 'boj-notes' });
  const notes = BOJ.notes.mount(notesView);
  const tabButtons = {};
  let submissions = null;
  function showTab(name) {
    problemView.style.display = name === 'problem' ? '' : 'none';
    submissionsView.style.display = name === 'submissions' ? '' : 'none';
    notesView.style.display = name === 'notes' ? '' : 'none';
    for (const [key, b] of Object.entries(tabButtons)) {
      const on = key === name;
      Object.assign(b.style, {
        background: on ? 'rgba(0,118,192,.12)' : 'none',
        color: on ? '#0076c0' : '#555',
        fontWeight: on ? 'bold' : '',
      });
    }
    if (name === 'submissions') submissions?.refresh();
    if (name === 'notes') notes.open();
  }
  for (const [name, label] of [
    ['problem', 'Problem'],
    ['submissions', 'Submissions'],
    ['notes', 'Notes'],
  ]) {
    tabButtons[name] = el(
      'button',
      {
        padding: '4px 10px',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        font: '13px sans-serif',
      },
      { textContent: label, onclick: () => showTab(name) },
    );
    tabRow.append(tabButtons[name]);
  }
  panel.append(tabRow, problemView, submissionsView, notesView);
  showTab('problem');

  const toggle = el('button', {
    position: 'fixed',
    top: '16px',
    zIndex: 100000,
    padding: '6px 12px',
    border: '1px solid #999',
    borderRadius: '4px',
    background: '#fff',
    cursor: 'pointer',
  });

  // The line between the panel and the page, a little wider than it looks so it is easy to grab.
  const divider = el(
    'div',
    {
      position: 'fixed',
      top: 0,
      width: '9px',
      height: '100vh',
      zIndex: 100000,
      cursor: 'col-resize',
    },
    { title: 'Drag to resize · double-click to reset', id: 'boj-problem-divider' },
  );

  const isOpen = () => panel.style.display !== 'none';
  const setOpen = (open) => {
    panel.style.display = open ? 'block' : 'none';
    divider.style.display = open ? 'block' : 'none';
    toggle.textContent = open ? 'Hide problem' : 'Show problem';
    // Open: pin to the panel's top-right corner. Closed: screen's top-left.
    toggle.style.transform = open ? 'translateX(calc(-100% - 16px))' : '';
    applyWidth();
  };
  function applyWidth() {
    const open = isOpen();
    panel.style.width = W();
    document.body.style.marginLeft = open ? W() : '';
    document.documentElement.classList.toggle('boj-problem-open', open);
    toggle.style.left = open ? W() : '16px';
    divider.style.left = `calc(${W()} - 5px)`;
    // The page's editor (CodeMirror) measures itself again on a resize event.
    dispatchEvent(new Event('resize'));
  }
  toggle.onclick = () => setOpen(!isOpen());

  const clampWidth = (vw) => Math.round(Math.min(75, Math.max(20, vw)) * 10) / 10;
  divider.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    divider.setPointerCapture(e.pointerId);
    document.body.style.userSelect = 'none';
    let frame = 0;
    const move = (m) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        width = clampWidth((m.clientX / innerWidth) * 100);
        applyWidth();
      });
    };
    divider.addEventListener('pointermove', move);
    divider.addEventListener(
      'pointerup',
      () => {
        divider.removeEventListener('pointermove', move);
        document.body.style.userSelect = '';
        chrome.storage.local.set({ problemPanelWidth: width });
      },
      { once: true },
    );
  });
  divider.ondblclick = () => {
    width = DEFAULT_WIDTH;
    applyWidth();
    chrome.storage.local.set({ problemPanelWidth: width });
  };

  // BOJ's MathJax config adds each formula's TeX as hidden text (.mjx-copytext) so copying
  // keeps the source; the problem page's stylesheet hides it, the submit page's doesn't.
  document.head.append(
    el('style', null, {
      textContent: `#boj-problem-panel .mjx-copytext {
    display: inline-block; position: absolute; top: 0; left: 0; width: 0; height: 0;
    opacity: 0; overflow: hidden; }`,
    }),
  );
  // Beside the panel the submit form has little room: drop BOJ's fixed page width and its
  // column of labels (문제, 언어, 소스 코드 ...) on the left, so the form starts at the panel's edge.
  // The problem's menu above the form (제출, 맞힌 사람, 채점 현황 ...) and the space around it
  // are made shorter, panel or not.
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
  document.body.append(panel, divider, toggle);
  setOpen(true);
  chrome.storage.local.get({ problemPanelWidth: DEFAULT_WIDTH }, ({ problemPanelWidth }) => {
    width = clampWidth(problemPanelWidth);
    applyWidth();
  });

  // The problem page is cached (problem.js); ↻ asks BOJ for it again.
  let failed = false;
  async function render(force = false) {
    failed = false;
    try {
      const { ok, status, doc, at } = await BOJ.problem.load(force);
      if (!ok) throw new Error(`HTTP ${status}`);

      const body = doc.getElementById('problem-body');
      if (!body) throw new Error('the problem text (#problem-body) was not found');

      const title = el('h2', { paddingRight: '110px' }); // keep clear of the toggle button
      const link = el('a', null, {
        href: `/problem/${id}`,
        target: '_blank',
        textContent: `#${id}: ${doc.getElementById('problem_title')?.textContent ?? ''}`,
      });
      title.append(link, reloadButton(at));

      const info = doc.getElementById('problem-info');
      const bodyCopy = document.importNode(body, true);
      problemView.replaceChildren(title, ...(info ? [document.importNode(info, true)] : []), bodyCopy);

      BOJ.problemLanguage.addSwitch(doc, bodyCopy, link, title);
      // Formulas: src/page/mathjax.js typesets the panel with the page's own MathJax.
      BOJ.page.typesetPanel();
    } catch (e) {
      failed = true;
      const open = el('a', null, { href: `/problem/${id}`, target: '_blank', textContent: 'Open the problem page' });
      problemView.replaceChildren(`Could not load the problem: ${e.message} `, el('br'), open, reloadButton());
    }
  }
  // Opening the problem page (in another tab) stores it; show it then.
  BOJ.problem.onStored(() => {
    if (failed) render();
  });

  // ↻ next to the title; its tooltip says when the shown copy was fetched.
  function reloadButton(at) {
    const button = el(
      'button',
      {
        border: 'none',
        background: 'none',
        color: '#999',
        cursor: 'pointer',
        fontSize: '14px',
        marginLeft: '8px',
        verticalAlign: 'middle',
      },
      {
        type: 'button',
        textContent: '↻',
        title: `${at ? `Loaded ${BOJ.dom.ago(at)} · ` : ''}click to reload`,
      },
    );
    button.onclick = () => {
      button.disabled = true;
      button.textContent = '…';
      render(true);
    };
    return button;
  }

  render();

  // My submissions. Coming back to this page right after submitting (with the newest still
  // being judged) opens their tab; it is read again whenever the page is shown again.
  let first = true;
  submissions = BOJ.submissions.mount(submissionsView, id, (rows) => {
    if (first && rows[0]?.pending) showTab('submissions');
    first = false;
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted) {
      first = true;
      submissions.refresh();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && submissionsView.style.display !== 'none') submissions.refresh();
  });
})();
