// DOM helpers for the content scripts. Content-script modules hang off one global
// namespace, BOJ (isolated world, not visible to the page); this file is loaded first.
globalThis.BOJ ??= {};

BOJ.dom = (() => {
  // el('div', { color: 'red' }, { textContent: 'hi' })
  // A button is type="button" unless props say otherwise: the editor bar and the bottom panel
  // sit inside BOJ's submit <form>, where a plain <button> would submit the code. It is also
  // marked data-boj-panel, so the form can tell the extension's buttons from BOJ's own.
  const el = (tag, style, props) => {
    const node = document.createElement(tag);
    if (tag === 'button') {
      node.type = 'button';
      node.dataset.bojPanel = '';
    }
    Object.assign(node, props);
    Object.assign(node.style, style);
    return node;
  };

  // The look of the buttons in the bottom-right row.
  const BUTTON_STYLE = {
    padding: '6px 12px',
    border: '1px solid #999',
    borderRadius: '4px',
    background: '#fff',
    cursor: 'pointer',
  };

  // Esc closes a popup, only while it is open so Esc keeps working elsewhere.
  const closeOnEscape = (isOpen, close) =>
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && isOpen()) close();
      },
      true,
    );

  // A click outside the popup (and outside the button that opens it) closes it.
  const closeOnOutsideClick = (isOpen, close, ...inside) =>
    document.addEventListener('mousedown', (e) => {
      if (isOpen() && !inside.some((node) => node.contains(e.target))) close();
    });

  // How long ago a timestamp was, e.g. "3 hours ago".
  const ago = (at) => {
    const minutes = Math.floor((Date.now() - at) / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
    return `${Math.floor(minutes / (24 * 60))} d ago`;
  };

  // Button icons, drawn in currentColor so dark mode inverts them like text.
  const svg = (w, h, body, extra = '') =>
    `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;
  const ICONS = {
    run: svg(12, 12, '<path d="M2.5 1.5v9l8-4.5z" fill="currentColor" stroke="none"/>'),
    check: svg(13, 13, '<path d="M2.5 7l3 3 5.5-6.5"/>', 'stroke-width="1.7"'),
    template: svg(
      16,
      16,
      '<path d="M6 2.5c-1.6 0-2 .7-2 1.9v1.5c0 .9-.4 1.6-1.5 1.6 1.1 0 1.5.7 1.5 1.6v1.5c0 1.2.4 1.9 2 1.9M10 2.5c1.6 0 2 .7 2 1.9v1.5c0 .9.4 1.6 1.5 1.6-1.1 0-1.5.7-1.5 1.6v1.5c0 1.2-.4 1.9-2 1.9"/>',
    ),
    drafts: svg(
      16,
      16,
      '<path d="M2.8 8a5.2 5.2 0 1 0 1.5-3.7"/><path d="M2.4 2.4v2.6H5"/><path d="M8 5v3.2l2.2 1.3"/>',
    ),
    timer: svg(16, 16, '<circle cx="8" cy="9" r="5.5"/><path d="M8 6v3l2 1.5M6.5 1.5h3M8 1.5v2M12.6 4.2l1 -1"/>'),
    keyboard: svg(
      20,
      14,
      '<rect x="0.65" y="0.65" width="18.7" height="12.7" rx="2" stroke-width="1.3"/><path stroke-width="1.6" d="M4 4.5h.01M7 4.5h.01M10 4.5h.01M13 4.5h.01M16 4.5h.01M4 7.5h.01M7 7.5h.01M10 7.5h.01M13 7.5h.01M16 7.5h.01M6 10.5h8"/>',
    ),
  };

  return { el, BUTTON_STYLE, ICONS, closeOnEscape, closeOnOutsideClick, ago };
})();
