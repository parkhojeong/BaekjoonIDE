// Problem panel: shows the problem on the left side of the submit page.
//
// BOJ sends X-Frame-Options: DENY, so an iframe stays blank. The problem page is fetched
// instead, or taken from the copy stored when it was visited (problem.js), and its body
// copied into a side panel.
(async () => {
  if (!BOJ.problem.valid) return;
  const { el } = BOJ.dom;
  const { id } = BOJ.problem;
  const WIDTH = '45vw';

  const panel = el('div', {
    position: 'fixed', top: 0, left: 0, width: WIDTH, height: '100vh',
    overflowY: 'auto', boxSizing: 'border-box', padding: '16px 20px',
    borderRight: '1px solid #ccc', background: '#fff', zIndex: 99999,
  }, { id: 'boj-problem-panel', textContent: 'Loading the problem…' });

  const toggle = el('button', {
    position: 'fixed', top: '16px', zIndex: 100000,
    padding: '6px 12px', border: '1px solid #999', borderRadius: '4px',
    background: '#fff', cursor: 'pointer',
  });

  const setOpen = (open) => {
    panel.style.display = open ? 'block' : 'none';
    document.body.style.marginLeft = open ? WIDTH : '';
    toggle.textContent = open ? 'Hide problem' : 'Show problem';
    // Open: pin to the panel's top-right corner. Closed: screen's top-left.
    toggle.style.left = open ? WIDTH : '16px';
    toggle.style.transform = open ? 'translateX(calc(-100% - 16px))' : '';
  };
  toggle.onclick = () => setOpen(panel.style.display === 'none');

  // BOJ's MathJax config adds each formula's TeX as hidden text (.mjx-copytext) so copying
  // keeps the source; the problem page's stylesheet hides it, the submit page's doesn't.
  document.head.append(el('style', null, {
    textContent: `#boj-problem-panel .mjx-copytext {
    display: inline-block; position: absolute; top: 0; left: 0; width: 0; height: 0;
    opacity: 0; overflow: hidden; }`,
  }));
  document.body.append(panel, toggle);
  setOpen(true);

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
      panel.replaceChildren(title, ...(info ? [document.importNode(info, true)] : []), bodyCopy);

      BOJ.problemLanguage.addSwitch(doc, bodyCopy, link, title);
      // Formulas: src/page/mathjax.js typesets the panel with the page's own MathJax.
      BOJ.page.typesetPanel();
    } catch (e) {
      failed = true;
      const open = el('a', null, { href: `/problem/${id}`, target: '_blank', textContent: 'Open the problem page' });
      panel.replaceChildren(`Could not load the problem: ${e.message} `, el('br'), open, reloadButton());
    }
  }
  // Opening the problem page (in another tab) stores it; show it then.
  BOJ.problem.onStored(() => {
    if (failed) render();
  });

  // ↻ next to the title; its tooltip says when the shown copy was fetched.
  function reloadButton(at) {
    const button = el('button', {
      border: 'none', background: 'none', color: '#999', cursor: 'pointer', fontSize: '14px', marginLeft: '8px',
      verticalAlign: 'middle',
    }, {
      type: 'button',
      textContent: '↻',
      title: `${at ? `Loaded ${BOJ.dom.ago(at)} · ` : ''}click to reload`,
    });
    button.onclick = () => {
      button.disabled = true;
      button.textContent = '…';
      render(true);
    };
    return button;
  }

  render();
})();
