// Runs in the page's own JS world (manifest "world": "MAIN"), where window.MathJax lives.
//
// Typesets the problem panel's formulas (after it is filled, and after a language switch).
// The submit page already loads MathJax with BOJ's config, but its one automatic pass runs
// at page load, before the panel has content; so typeset the panel explicitly once MathJax
// is ready. Only the page's own MathJax is used: the extension never loads a script from
// outside its package, so on a page without MathJax the formulas stay as TeX source.
(() => {
  const ready = () => typeof window.MathJax?.typesetPromise === 'function' && window.MathJax.startup?.promise;
  let mathJaxReady = null;
  function mathJax() {
    mathJaxReady ??= (async () => {
      const pageHasIt = [...document.scripts].some((s) => /mathjax/i.test(s.src));
      for (let i = 0; i < (pageHasIt ? 100 : 0) && !ready(); i++) await new Promise((r) => setTimeout(r, 100));
      if (!ready()) return null;
      await window.MathJax.startup.promise;
      return window.MathJax;
    })();
    return mathJaxReady;
  }

  document.addEventListener('boj-panel-typeset', async () => {
    const panel = document.getElementById('boj-problem-panel');
    if (!panel) return;
    try {
      const mj = await mathJax();
      if (!mj) return;
      mj.typesetClear?.([panel]); // the language switch replaces the panel's HTML
      await mj.typesetPromise([panel]);
    } catch (e) {
      console.warn('[boj-panel] could not typeset the formulas', e);
    }
  });
})();
