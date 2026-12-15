// Problem page (/problem/<id>): store the page for the submit page (problem-cache.js).
//
// Runs at document_start so this DOMContentLoaded listener comes before the page's own:
// the page is saved as BOJ sent it, before MathJax draws the formulas or the page's
// language switch rewrites the text.
(() => {
  const id = location.pathname.match(/^\/problem\/(\d+)$/)?.[1];
  if (!id) return;
  document.addEventListener(
    'DOMContentLoaded',
    () => {
      if (!document.getElementById('problem-body')) return; // e.g. a problem that can't be viewed
      BOJ.problemCache.put(id, document).catch((e) => console.warn('[boj] could not store the problem', e));
    },
    { once: true },
  );
})();
