// The Problem tab of the problem panel (panel.js): the problem's text, copied from its page.
//
// BOJ sends X-Frame-Options: DENY, so an iframe stays blank. The problem page is fetched
// instead, or taken from the copy stored when it was visited (problem.js), and its body
// copied into the view. ↻ next to the title asks BOJ for it again.
BOJ.problemView = (() => {
  const { el } = BOJ.dom;

  // BOJ's MathJax config adds each formula's TeX as hidden text (.mjx-copytext) so copying
  // keeps the source; the problem page's stylesheet hides it, the submit page's doesn't.
  document.head.append(
    el('style', null, {
      textContent: `#boj-problem-panel .mjx-copytext {
    display: inline-block; position: absolute; top: 0; left: 0; width: 0; height: 0;
    opacity: 0; overflow: hidden; }`,
    }),
  );

  // Shows the problem in container.
  function mount(container) {
    const { id } = BOJ.problem;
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
        container.replaceChildren(title, ...(info ? [document.importNode(info, true)] : []), bodyCopy);

        BOJ.problemLanguage.addSwitch(doc, bodyCopy, link, title);
        // Formulas: mathjax.page.js typesets the panel with the page's own MathJax.
        BOJ.page.typesetPanel();
      } catch (e) {
        failed = true;
        const open = el('a', null, { href: `/problem/${id}`, target: '_blank', textContent: 'Open the problem page' });
        container.replaceChildren(`Could not load the problem: ${e.message} `, el('br'), open, reloadButton());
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
  }

  return { mount };
})();
