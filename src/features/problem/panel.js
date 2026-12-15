// Problem panel: shows the problem on the left side of the submit page, and in its other
// tabs my submissions to it (submissions.js) and my notes on it (notes.js).
// The Problem tab is problem-view.js.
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
  BOJ.problemView.mount(problemView);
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

  document.body.append(panel, divider, toggle);
  setOpen(true);
  chrome.storage.local.get({ problemPanelWidth: DEFAULT_WIDTH }, ({ problemPanelWidth }) => {
    width = clampWidth(problemPanelWidth);
    applyWidth();
  });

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
