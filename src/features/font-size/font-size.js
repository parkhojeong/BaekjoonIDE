// The editor's font size: A− and A+ in the card's header, a pixel at a time. Kept for every
// problem in chrome.storage.local "editorFontSize"; until it is changed the editor keeps the
// page's own size.
(() => {
  const { el } = BOJ.dom;
  const frame = BOJ.editorFrame;
  const MIN = 10;
  const MAX = 28;

  // A rule rather than the editor's own style, so it holds before the editor shows up.
  const rule = el('style', null, { id: 'boj-font-size' });
  document.head.append(rule);

  const editor = () => document.querySelector('.CodeMirror');
  const current = () => parseFloat(getComputedStyle(editor() ?? document.body).fontSize) || 14;
  const describe = () => `(now ${Math.round(current())}px)`;

  function apply(px) {
    rule.textContent = px ? `.CodeMirror { font-size: ${px}px !important; }` : '';
    // CodeMirror measures its lines again on a window resize event.
    dispatchEvent(new Event('resize'));
    smaller.title = `Smaller text ${describe()}`;
    larger.title = `Larger text ${describe()}`;
  }

  function step(by) {
    const px = Math.min(MAX, Math.max(MIN, Math.round(current()) + by));
    apply(px);
    chrome.storage.local.set({ editorFontSize: px });
  }

  const smaller = frame.addButton('A−', { title: 'Smaller text', side: 'right', order: 0 });
  const larger = frame.addButton('A+', { title: 'Larger text', side: 'right', order: 0 });
  for (const [b, by] of [
    [smaller, -1],
    [larger, 1],
  ]) {
    b.style.font = '600 12px sans-serif';
    b.onclick = () => step(by);
  }

  chrome.storage.local.get('editorFontSize').then(({ editorFontSize }) => apply(editorFontSize));
})();
