// 📚 button and window: the workbooks kept as shortcuts, then per group two foldable
// sections: its workbooks' names and its practices' names (연습).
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

  // One of a group's lists, read when its section is open (fetched only if not stored yet or
  // too old, or on ↻); `age` says when the shown copy was fetched.
  //   workbook: 👥 <group>, open at first
  //   practice: 🏁 <group> · 연습, folded at first (nothing is asked of BOJ until it is opened)
  const LISTS = {
    workbook: {
      title: (name) => `👥 ${name}`,
      key: (gid) => `group:${gid}`,
      page: (gid) => `/group/workbook/${gid}`,
      open: "Open the group's workbook page",
      empty: 'No workbooks, or you cannot see them (are you a member of the group?)',
      folded: false,
    },
    practice: {
      title: (name) => `🏁 ${name} · 연습`,
      key: (gid) => `practice:${gid}`,
      page: (gid) => `/group/practice/${gid}`,
      open: "Open the group's practice page",
      empty: 'No practices, or you cannot see them (are you a member of the group?)',
      folded: true,
    },
  };

  function groupSection(g, kind) {
    const list = LISTS[kind];
    let sec;
    const age = el('span', { color: '#aaa', fontSize: '11px', fontWeight: 'normal', whiteSpace: 'nowrap' });
    const load = (forceLoad) => {
      sec.content.replaceChildren(note('Loading…'));
      sources
        .groupList(kind, g.gid, forceLoad)
        .then(({ items, groupName, at, page }) => {
          age.textContent = ago(at);
          age.title = `List loaded ${ago(at)} · ↻ reloads it`;
          if (groupName && groupName !== g.name) {
            sec.title.textContent = list.title(groupName);
            groups.rename(g.gid, groupName);
          }
          sec.content.replaceChildren(
            ...(items.length
              ? items.map((w) => linkRow(w.href, w.title))
              : [note(list.empty), ...(page ? [note(`BOJ sent: ${page}`, '#999')] : [])]),
          );
        })
        .catch((e) => {
          sec.content.replaceChildren(note(`Could not load: ${e.message}`, '#c62828'));
        });
    };
    const actions = [age, openLink(list.page(g.gid), list.open), smallButton('↻', 'Reload', () => load(true))];
    // ✕ on the group's first section removes the whole group.
    if (kind === 'workbook')
      actions.push(smallButton('✕', 'Remove from the list', () => groups.remove(g.gid).then(() => render())));
    sec = section(list.key(g.gid), list.title(g.name), actions, () => queueMicrotask(() => load(false)), {
      folded: list.folded,
    });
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
      for (const kind of ['workbook', 'practice']) {
        const sec = groupSection(g, kind);
        nodes.push(sec.head, sec.content);
      }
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
