// The button row in the bottom-right corner of the submit page, and the keyboard shortcuts of
// the buttons. The editor's own buttons live in the bar above it (editor-frame.js); the corner
// keeps the 📚 문제집 button (workbook/panel.js finds the row by its id, #boj-panel-buttons).
BOJ.toolbar = (() => {
  const { el } = BOJ.dom;
  // Shortcuts use ⌘ on a Mac and Ctrl elsewhere.
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  const mod = isMac ? '⌘' : 'Ctrl+';

  // Column anchored to the corner: anything floating (toasts aside) sits above the row.
  const box = el('div', {
    position: 'fixed',
    right: '16px',
    bottom: '16px',
    zIndex: 100000,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '6px',
  });
  const row = el('div', { display: 'flex', gap: '6px', alignItems: 'center' }, { id: 'boj-panel-buttons' });
  box.append(row);
  document.body.append(box);

  // ⌘ (Ctrl) + the key with this physical code presses the button. Listen in the capture phase
  // so shortcuts work while typing in BOJ's editor; match the physical key so a Korean IME
  // doesn't matter. (⌘/ toggles comments in the editor; see comment-toggle.page.js.)
  const shortcuts = {};
  const addShortcut = (button, code) => {
    shortcuts[code] = button;
  };
  window.addEventListener(
    'keydown',
    (e) => {
      const button = shortcuts[e.code];
      if (!button || !(isMac ? e.metaKey : e.ctrlKey) || e.shiftKey || e.altKey) return;
      if (button.style.display === 'none') return;
      e.preventDefault();
      e.stopPropagation();
      if (!button.disabled) button.click();
    },
    true,
  );

  return { box, row, mod, addShortcut };
})();
