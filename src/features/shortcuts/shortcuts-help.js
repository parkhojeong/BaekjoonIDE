// Keyboard-icon button at the right end of the bar above the editor: a window listing every
// keyboard shortcut, so the buttons don't have to carry hints (each tooltip still names its key).
(() => {
  const { el, ICONS, closeOnEscape, closeOnOutsideClick } = BOJ.dom;
  const { mod } = BOJ.toolbar;

  const GROUPS = [
    [
      'Buttons',
      [
        [`${mod}'`, 'Run'],
        [`${mod}.`, 'Autocomplete on / off'],
      ],
    ],
    ['Editor', [[`${mod}/`, 'Comment / uncomment the selected lines']]],
    [
      'Autocomplete list',
      [
        ['Ctrl+Space', 'Open the list'],
        ['↑ ↓', 'Choose'],
        ['Enter / Tab', 'Insert'],
        ['Esc', 'Close'],
      ],
    ],
  ];

  const button = BOJ.editorFrame.addButton('', {
    icon: ICONS.keyboard,
    title: 'Keyboard shortcuts',
    side: 'right',
    order: 3,
  });

  const panel = el('div', {
    display: 'none',
    position: 'absolute',
    right: '0',
    top: 'calc(100% + 4px)',
    zIndex: 100001,
    textAlign: 'left',
    padding: '4px 14px 10px',
    background: '#fff',
    border: '1px solid #999',
    borderRadius: '6px',
    boxShadow: '0 2px 10px rgba(0,0,0,.2)',
    fontSize: '13px',
    color: '#222',
  });
  // One table for all groups, so the key column lines up.
  const table = el('table', { borderCollapse: 'collapse' });
  for (const [title, keys] of GROUPS) {
    const head = el('tr');
    head.append(el('td', { fontWeight: 'bold', padding: '8px 0 4px' }, { colSpan: 2, textContent: title }));
    table.append(head);
    for (const [key, what] of keys) {
      const tr = el('tr');
      tr.append(
        el(
          'td',
          { padding: '2px 16px 2px 0', whiteSpace: 'nowrap', font: '12px Menlo, Consolas, monospace' },
          { textContent: key },
        ),
        el('td', { padding: '2px 0' }, { textContent: what }),
      );
      table.append(tr);
    }
  }
  panel.append(table);
  button.parentElement.append(panel); // the right side of the bar: opens just below the button

  const isOpen = () => panel.style.display !== 'none';
  const close = () => {
    panel.style.display = 'none';
  };
  button.onclick = () => {
    panel.style.display = isOpen() ? 'none' : 'block';
  };
  closeOnEscape(isOpen, close);
  closeOnOutsideClick(isOpen, close, panel, button);
})();
