// 📚 button and window: the workbooks kept as shortcuts, then one foldable section per
// group listing its workbooks' names and then its practices' (연습).
// On the submit page the button joins the toolbar row; elsewhere it floats bottom-right.
(() => {
  const { el, BUTTON_STYLE, ago } = BOJ.dom;
  const { groups, sources, shortcuts } = BOJ.workbook;
  const { note, openLink, linkRow, smallButton, section, loadCollapsed } = BOJ.workbook.widgets;

  const toggle = el('button', BUTTON_STYLE, { textContent: '📚 문제집', title: 'Group workbooks and shortcuts' });
  const toolbarRow = document.getElementById('boj-panel-buttons'); // core/toolbar.js
  if (toolbarRow) toolbarRow.prepend(toggle);
  else {
    Object.assign(toggle.style, { position: 'fixed', right: '16px', bottom: '16px', zIndex: 100000 });
    document.body.append(toggle);
  }

  const panel = el('div', {
    display: 'none',
    flexDirection: 'column',
    position: 'fixed',
    right: '16px',
    bottom: '64px',
    zIndex: 100001,
    width: 'min(420px, calc(100vw - 32px))',
    maxHeight: 'min(640px, calc(100vh - 96px))',
    boxSizing: 'border-box',
    background: '#fff',
    border: '1px solid #999',
    borderRadius: '6px',
    boxShadow: '0 2px 10px rgba(0,0,0,.2)',
    fontSize: '13px',
    color: '#222',
  });
  const body = el('div', { flex: '1', overflowY: 'auto', padding: '8px 12px' });
  const foot = el('form', {
    display: 'flex',
    gap: '6px',
    padding: '8px 12px',
    borderTop: '1px solid #ddd',
    margin: '0',
  });
  const groupInput = el(
    'input',
    { flex: '1', padding: '4px 6px', border: '1px solid #ccc', borderRadius: '4px' },
    { placeholder: 'Group number or address (e.g. 25455)' },
  );
  foot.append(
    groupInput,
    el('button', { padding: '4px 10px', cursor: 'pointer' }, { textContent: 'Add group', type: 'submit' }),
  );
  panel.append(body, foot);
  document.body.append(panel);
  const isOpen = () => panel.style.display !== 'none';
  const close = () => {
    panel.style.display = 'none';
  };

  // One group: its workbooks, then (after a "--" line) its practices marked "(연습)", if it has
  // any. Both lists are read when the section is open (the workbooks only if not stored yet,
  // the practices when their copy is over an hour old; both on ↻); `age` says when the shown
  // workbook list was fetched.
  function groupSection(g) {
    let sec;
    const age = el('span', { color: '#aaa', fontSize: '11px', fontWeight: 'normal', whiteSpace: 'nowrap' });
    const workbooks = el('div');
    const practices = el('div', null, { className: 'boj-wb-practices' });
    const load = (forceLoad) => {
      sec.content.replaceChildren(workbooks, practices);
      workbooks.replaceChildren(note('Loading…'));
      practices.replaceChildren();
      sources
        .groupList('workbook', g.gid, forceLoad)
        .then(({ items, groupName, at, page }) => {
          age.textContent = ago(at);
          age.title = `List loaded ${ago(at)} · ↻ reloads it`;
          if (groupName && groupName !== g.name) {
            sec.title.textContent = `👥 ${groupName}`;
            groups.rename(g.gid, groupName);
          }
          workbooks.replaceChildren(
            ...(items.length
              ? items.map((w) => linkRow(w.href, w.title))
              : [
                  note('No workbooks, or you cannot see them (are you a member of the group?)'),
                  ...(page ? [note(`BOJ sent: ${page}`, '#999')] : []),
                ]),
          );
        })
        .catch((e) => {
          workbooks.replaceChildren(note(`Could not load: ${e.message}`, '#c62828'));
        });
      sources
        .groupList('practice', g.gid, forceLoad)
        .then(({ items }) => {
          if (!items.length) return;
          practices.replaceChildren(
            el('div', { color: '#bbb', fontSize: '12px', padding: '2px 0' }, { textContent: '--' }),
            ...items.map((p) => linkRow(p.href, `${p.title} (연습)`)),
          );
        })
        .catch(() => {}); // practices that cannot be read are left out
    };
    sec = section(
      `group:${g.gid}`,
      `👥 ${g.name}`,
      [
        age,
        openLink(`/group/workbook/${g.gid}`, "Open the group's workbook page"),
        smallButton('↻', 'Reload', () => load(true)),
        smallButton('✕', 'Remove from the list', () => groups.remove(g.gid).then(() => render())),
      ],
      () => queueMicrotask(() => load(false)),
    );
    return sec;
  }

  // ⭐ Shortcuts: workbooks added by hand. On a workbook's own page, a button adds (or
  // removes) that workbook.
  async function shortcutSection() {
    const [list, here] = [await shortcuts.list(), shortcuts.current()];
    const sec = section('shortcuts', '⭐ Shortcuts', []);
    if (here) {
      const added = await shortcuts.has(here.href);
      sec.content.append(
        el(
          'button',
          {
            display: 'block',
            width: '100%',
            margin: '2px 0 6px',
            padding: '5px 8px',
            cursor: 'pointer',
            textAlign: 'left',
            border: '1px dashed #999',
            borderRadius: '4px',
            background: 'none',
            color: added ? '#888' : '#0076c0',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          },
          {
            type: 'button',
            textContent: added ? `✓ Added: ${here.title} (click to remove)` : `＋ Add this workbook: ${here.title}`,
            onclick: () => (added ? shortcuts.remove(here.href) : shortcuts.add(here)).then(() => render()),
          },
        ),
      );
    }
    sec.content.append(
      ...(list.length
        ? list.map((w) =>
            linkRow(
              w.href,
              w.title,
              smallButton('✕', 'Remove the shortcut', () => shortcuts.remove(w.href).then(() => render())),
            ),
          )
        : here
          ? []
          : [note('Open this window on a workbook page (/workbook/view/…) to add it as a shortcut.')]),
    );
    return sec;
  }

  async function render() {
    const groupList = await groups.list();
    await loadCollapsed();
    const starred = await shortcutSection();
    const nodes = [starred.head, starred.content];
    if (!groupList.length) {
      const empty = section('groups-empty', '👥 Groups', []);
      empty.content.append(
        note('A group is added when you visit one of its pages. You can also add one by number below.'),
      );
      nodes.push(empty.head, empty.content);
    }
    for (const g of groupList) {
      const sec = groupSection(g);
      nodes.push(sec.head, sec.content);
    }
    body.replaceChildren(...nodes);
  }

  toggle.onclick = () => {
    if (isOpen()) {
      close();
      return;
    }
    panel.style.display = 'flex';
    render();
  };
  foot.onsubmit = async (e) => {
    e.preventDefault();
    const gid = groupInput.value.match(/(\d+)\s*\/?\s*$/)?.[1];
    if (!gid) return;
    await groups.add(gid);
    groupInput.value = '';
    render();
  };
  groupInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') e.stopPropagation();
  });
  BOJ.dom.closeOnOutsideClick(isOpen, close, panel, toggle);
  BOJ.dom.closeOnEscape(isOpen, close);
})();
