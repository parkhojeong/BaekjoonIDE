// The bottom panel under the editor card: its tab row (Testcase, Test Result) is always there;
// the page under it opens with a tab and folds away again with ✕ or Esc.
// editor-frame.js places it.
BOJ.bottomPanel = (() => {
  const { el } = BOJ.dom;
  const LINE = '1px solid #ccc';

  const panel = el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      boxSizing: 'border-box',
      background: '#fff',
      color: '#222',
      border: LINE,
      borderRadius: '8px',
      overflow: 'hidden',
    },
    { id: 'boj-bottom-panel' },
  );
  const tabRow = el('div', {
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
    padding: '4px 6px',
  });
  const tabSpacer = el('div', { flex: '1', order: '99' });
  const body = el('div', {
    display: 'none',
    overflow: 'auto',
    maxHeight: '55vh',
    padding: '10px 12px',
    fontSize: '13px',
    borderTop: LINE,
  });
  const closeButton = el(
    'button',
    {
      display: 'none',
      width: '24px',
      height: '24px',
      padding: '0',
      border: 'none',
      background: 'none',
      color: '#777',
      cursor: 'pointer',
      font: '14px sans-serif',
      order: '100',
    },
    { textContent: '✕', title: 'Close (Esc)', onclick: () => close() },
  );
  tabRow.append(tabSpacer, closeButton);
  panel.append(tabRow, body);

  const tabs = {};
  let current = null;
  const isOpen = () => body.style.display !== 'none';
  const highlight = (name) => {
    for (const [key, tab] of Object.entries(tabs)) {
      const on = key === name;
      tab.content.style.display = on ? 'block' : 'none';
      tab.button.style.background = on ? 'rgba(0,118,192,.12)' : 'none';
      tab.button.style.color = on ? '#0076c0' : '#555';
      tab.button.style.fontWeight = on ? 'bold' : '';
    }
  };
  // Fold the page away; the tab row stays.
  function close() {
    body.style.display = 'none';
    closeButton.style.display = 'none';
    highlight(null);
  }

  // A tab: its button in the tab row and its page in the body. onSelect runs every time the
  // tab is opened (to rebuild what it shows), with { byUser } when its tab was clicked;
  // order places the tab among the others.
  function addTab(name, label, { onSelect, style, order = 0 } = {}) {
    const button = el(
      'button',
      {
        padding: '4px 10px',
        border: 'none',
        borderRadius: '4px',
        background: 'none',
        cursor: 'pointer',
        font: '13px sans-serif',
        color: '#555',
        order: String(order),
      },
      { textContent: label, onclick: () => (shown() === name ? close() : open(name, { byUser: true })) },
    );
    const content = el('div', { display: 'none', ...style });
    tabRow.insertBefore(button, tabSpacer);
    body.append(content);
    tabs[name] = { button, content, onSelect };
    return {
      content,
      setLabel: (text) => {
        button.textContent = text;
      },
    };
  }

  async function open(name, { byUser = false } = {}) {
    current = name;
    highlight(name);
    body.style.display = 'block';
    closeButton.style.display = '';
    await tabs[name].onSelect?.({ byUser });
  }
  const shown = () => (isOpen() ? current : null);
  BOJ.dom.closeOnEscape(isOpen, close);

  // element: the panel itself.
  return { element: panel, addTab, open, close, shown };
})();
