// Drafts button (an icon above the editor) and its menu of saved drafts: code preview on the left, list on the right.
// Hovering an entry previews it; clicking loads it.
BOJ.draftMenu = (() => {
  const { el, ICONS } = BOJ.dom;
  const store = BOJ.draftStore;
  const LOADED_MS = 4000; // how long "… loaded" notices stay up

  const timeText = (at) =>
    new Date(at).toLocaleString('en-US', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  const lineCount = (code) => code.split('\n').length;

  const frame = BOJ.editorFrame;
  const button = frame.addButton('', { icon: ICONS.drafts, title: 'Drafts', side: 'right', order: 2 });
  // The button shows how many drafts are kept; its tooltip and the status line, when the last
  // one was saved.
  const showSaved = (count, at) => {
    frame.setLabel(button, count ? String(count) : '');
    button.title = at ? `Drafts: load a saved one · last saved ${timeText(at)}` : 'Drafts: load a saved one';
    if (at) BOJ.editorStatus.setSaved(at);
  };

  // Put `code` in the editor, with a notice that can undo it.
  async function restore(code, message) {
    const before = await BOJ.page.getSource();
    BOJ.page.setSource(code);
    BOJ.toast(
      message,
      before?.trim() && before !== code ? [['Undo', () => BOJ.page.setSource(before)]] : [['Close']],
      LOADED_MS,
    );
  }

  // Fixed size so it doesn't jump around as the previewed code changes; both panes scroll.
  const FULL_SIZE = { width: 'min(1200px, calc(100vw - 32px))', height: 'min(720px, calc(100vh - 96px))' };
  const menu = el('div', {
    display: 'none',
    position: 'fixed',
    right: '16px',
    bottom: '64px',
    zIndex: 100001,
    ...FULL_SIZE,
    boxSizing: 'border-box',
    gap: '6px',
    alignItems: 'stretch',
    padding: '6px',
    background: '#fff',
    border: '1px solid #999',
    borderRadius: '6px',
    boxShadow: '0 2px 10px rgba(0,0,0,.2)',
    fontSize: '13px',
    color: '#222',
  });
  const preview = el('div', {
    flex: '1',
    minWidth: '0',
    overflow: 'auto',
    borderRight: '1px solid #ddd',
    paddingRight: '6px',
    font: '12px/1.45 Menlo, Consolas, monospace',
  });
  const list = el('div', { width: '270px', flex: 'none', overflowY: 'auto', overflowX: 'hidden' });
  menu.append(preview, list);
  document.body.append(menu);
  const menuOpen = () => menu.style.display !== 'none';
  const closeMenu = () => {
    menu.style.display = 'none';
  };

  // Code with line numbers; lines that don't appear in the current editor are highlighted.
  function showPreview(d, current) {
    const currentLines = new Set((current ?? '').split('\n').map((l) => l.trim()));
    const isNew = (line) => line.trim() && !currentLines.has(line.trim());
    const lines = d.code.split('\n');
    const changed = lines.filter(isNew).length;
    const head = el(
      'div',
      {
        position: 'sticky',
        top: '0',
        background: '#fff',
        color: '#777',
        padding: '2px 0 4px',
        font: '12px sans-serif',
      },
      {
        textContent: `${timeText(d.at)} · ${lines.length} lines${changed ? ` · ${changed} lines not in the current code` : ' · same as the current code'}`,
      },
    );
    const body = el('div', { minWidth: 'max-content' }); // highlight spans long lines when scrolled sideways
    lines.forEach((line, i) => {
      const row = el('div', { display: 'flex', whiteSpace: 'pre' });
      if (isNew(line)) row.style.background = 'rgba(46,160,67,.15)';
      row.append(
        el(
          'span',
          { width: '3em', flex: 'none', textAlign: 'right', paddingRight: '10px', color: '#aaa' },
          { textContent: String(i + 1) },
        ),
        el('span', null, { textContent: line || ' ' }),
      );
      body.append(row);
    });
    preview.replaceChildren(head, body);
  }

  button.onclick = async () => {
    if (menuOpen()) {
      closeMenu();
      return;
    }
    const [drafts, current] = [await store.load(), await BOJ.page.getSource()];
    list.replaceChildren();
    preview.style.display = drafts.length ? '' : 'none';
    // Fixed size with drafts to show; just fit the message when there are none.
    menu.style.width = drafts.length ? FULL_SIZE.width : 'auto';
    menu.style.height = drafts.length ? FULL_SIZE.height : 'auto';
    if (!drafts.length) list.append('No drafts saved yet');

    const items = drafts.map((d) => {
      const same = d.code === current;
      const tag = d.kind === 'run' ? ` · ▶ ${d.note ?? 'run'}` : d.session === store.session ? ' · editing now' : '';
      const label = `${timeText(d.at)} · ${lineCount(d.code)} lines${tag}${same ? ' (current)' : ''}`;
      const item = el(
        'div',
        {
          padding: '6px 8px',
          borderRadius: '4px',
          cursor: same ? 'default' : 'pointer',
          color: same ? '#999' : '#222',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        },
        { textContent: label, title: label },
      );
      item.onmouseenter = () => {
        items.forEach((other) => {
          other.style.background = '';
        });
        item.style.background = 'rgba(0,118,192,.1)';
        showPreview(d, current);
      };
      if (!same) {
        item.onclick = () => {
          closeMenu();
          restore(d.code, `Loaded the draft from ${timeText(d.at)}`);
        };
      }
      list.append(item);
      return item;
    });

    // Start on the newest entry that differs from the editor.
    const first = Math.max(
      0,
      drafts.findIndex((d) => d.code !== current),
    );
    if (drafts.length) items[first].onmouseenter();
    menu.style.display = 'flex';
  };
  BOJ.dom.closeOnOutsideClick(menuOpen, closeMenu, menu, button);
  BOJ.dom.closeOnEscape(menuOpen, closeMenu);

  return { button, showSaved, restore, timeText, LOADED_MS };
})();
