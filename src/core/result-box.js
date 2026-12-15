// The Test Result tab of the bottom panel (editor-frame.js): example-run output.
BOJ.resultBox = (() => {
  const { el } = BOJ.dom;
  const frame = BOJ.editorFrame;

  const tab = frame.addTab('result', 'Test Result', {
    order: 2,
    style: { font: '12px/1.45 Menlo, Consolas, monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-word' },
  });
  tab.content.id = 'boj-panel-result';

  const show = (nodes) => {
    tab.content.replaceChildren(...nodes);
    frame.open('result');
  };
  const hide = () => {
    if (frame.shown() === 'result') frame.close();
  };

  // Building blocks for what goes in the tab.
  const text = (s, color) => {
    const node = el('div', null, { textContent: s });
    if (color) node.style.color = color;
    return node;
  };
  const bold = (node) => {
    node.style.fontWeight = 'bold';
    node.style.marginBottom = '6px';
    return node;
  };
  // A message in a tinted box, e.g. a compile error.
  const errorBox = (nodes) => {
    const box = el('div', {
      background: 'rgba(229,57,53,.08)',
      borderRadius: '6px',
      padding: '8px 10px',
      marginTop: '4px',
    });
    box.append(...nodes);
    return box;
  };

  // A run's verdict as a heading: a large coloured title and, after it, grey details.
  const heading = (title, color, detail = '') => {
    const row = el('div', {
      display: 'flex',
      alignItems: 'baseline',
      flexWrap: 'wrap',
      gap: '4px 12px',
      margin: '2px 0 10px',
      fontFamily: 'sans-serif',
    });
    row.append(el('span', { fontSize: '19px', fontWeight: '600', color }, { textContent: title }));
    if (detail) row.append(el('span', { fontSize: '13px', color: '#777' }, { textContent: detail }));
    return row;
  };

  // A case's status on its chip: a small square, red ✕ / green ✓ / grey ▶.
  const STATUS = { bad: ['✕', '#e5534b'], good: ['✓', '#2e9e4f'], ran: ['▶', '#999'] };
  const statusIcon = (status) => {
    const [mark, color] = STATUS[status];
    return el(
      'span',
      {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '13px',
        height: '13px',
        borderRadius: '3px',
        background: color,
        color: '#fff',
        fontSize: '9px',
        fontWeight: 'bold',
        marginRight: '3px',
      },
      { textContent: mark },
    );
  };

  // A row of case chips (Testcase and Test Result tabs): one case shown at a time, so the panel
  // doesn't grow with the number of cases.
  // items: [{ label, status?, onRemove? }]; onSelect(i); extra: nodes after the chips (e.g. +).
  // A chip with onRemove shows × while the mouse is over it.
  function chips(items, selected, onSelect, extra = []) {
    const row = el('div', {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: '6px',
      marginBottom: '12px',
    });
    items.forEach((item, i) => {
      const on = i === selected;
      const chip = el(
        'button',
        {
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '5px 12px',
          border: 'none',
          borderRadius: '7px',
          cursor: 'pointer',
          font: '13px sans-serif',
          background: on ? 'rgba(127,127,127,.18)' : 'none',
          fontWeight: on ? '600' : '',
          color: on ? '#222' : '#666',
        },
        { onclick: () => onSelect(i) },
      );
      if (item.status) chip.append(statusIcon(item.status));
      chip.append(item.label);
      if (item.onRemove) {
        const x = el(
          'span',
          { visibility: 'hidden', color: '#888', padding: '0 2px', marginRight: '-6px' },
          { textContent: '×', title: 'Delete this case' },
        );
        x.onclick = (e) => {
          e.stopPropagation();
          item.onRemove();
        };
        chip.onmouseenter = () => {
          x.style.visibility = 'visible';
        };
        chip.onmouseleave = () => {
          x.style.visibility = 'hidden';
        };
        chip.append(x);
      }
      row.append(chip);
    });
    row.append(...extra);
    return row;
  }

  return { show, hide, text, bold, errorBox, heading, chips };
})();
