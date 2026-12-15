// The Submissions tab of the problem panel (panel.js): my submissions to this problem, as a
// table (read by status-page.js). While one is still being judged it is read again every few
// seconds, for a while. Under a runtime error: what it means (runtime-errors.js); next to a
// wrong verdict: how far judging had got (judged-percent.js).
BOJ.submissions = (() => {
  const { el } = BOJ.dom;
  const { user, statusUrl, load } = BOJ.statusPage;
  const POLL_MS = 2000;
  const POLL_FOR_MS = 10 * 60 * 1000;

  const link = (textContent, href) =>
    el('a', { color: '#0076c0' }, { textContent, href, target: '_blank', rel: 'noopener' });

  function table(rows) {
    const t = el('table', { width: '100%', borderCollapse: 'collapse', font: '13px sans-serif' });
    const cell = (tag, content, style) => {
      const c = el(tag, {
        padding: '7px 8px',
        textAlign: 'left',
        borderBottom: '1px solid #eee',
        whiteSpace: 'nowrap',
        ...style,
      });
      c.append(content);
      return c;
    };
    const head = el('tr');
    for (const h of ['#', 'Result', 'Memory', 'Time', 'Language', 'Submitted'])
      head.append(cell('th', h, { color: '#777', fontWeight: 'normal' }));
    t.append(head);
    for (const r of rows) {
      const tr = el('tr');
      const result = el('span', { color: r.color, fontWeight: '600', whiteSpace: 'normal' }, { textContent: r.result });
      const resultCell = cell('td', result, { whiteSpace: 'normal' });
      if (r.lastPercent !== undefined) {
        resultCell.append(
          ' ',
          el(
            'span',
            { color: '#dd4124', fontSize: '12px' },
            {
              textContent: `(${r.lastPercent}%)`,
              title: 'How far judging had got before it failed',
              className: 'boj-last-percent',
            },
          ),
        );
      }
      for (const href of r.links) resultCell.append(' ', link('↗', href));
      if (r.explain) {
        resultCell.append(
          el(
            'div',
            { color: '#777', fontSize: '12px', fontWeight: 'normal', marginTop: '2px', maxWidth: '360px' },
            {
              textContent: r.explain,
              className: 'boj-rte-explain',
            },
          ),
        );
      }
      const unit = (v, u) => (/^\d+$/.test(v) ? `${v} ${u}` : v);
      tr.append(
        cell('td', r.id ? link(r.id, `/source/${r.id}`) : ''),
        resultCell,
        cell('td', unit(r.memory, 'KB')),
        cell('td', unit(r.time, 'ms')),
        cell('td', r.language, { whiteSpace: 'normal' }),
        cell('td', r.at, { color: '#777' }),
      );
      t.append(tr);
    }
    return t;
  }

  // Shows the list in container. onLoad(rows) after every read.
  // -> { refresh } (reads again and keeps following a pending submission).
  function mount(container, id, onLoad) {
    let timer = 0;
    let until = 0;
    const header = el('div', {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      margin: '4px 0 10px',
      font: '13px sans-serif',
      color: '#777',
    });
    const body = el('div', null, { textContent: 'Loading…' });
    container.replaceChildren(header, body);
    const refreshButton = el(
      'button',
      { border: 'none', background: 'none', color: '#999', cursor: 'pointer', fontSize: '14px' },
      { textContent: '↻', title: 'Read again', onclick: () => refresh() },
    );
    const note = el('span');
    header.append(note, refreshButton, el('span', { flex: '1' }), link('Open 채점 현황', statusUrl(id)));

    async function read() {
      clearTimeout(timer);
      let rows = null;
      try {
        rows = await load(id);
        await BOJ.judgedPercent.remember(rows);
        body.replaceChildren(
          rows.length
            ? table(rows)
            : user()
              ? 'No submissions to this problem yet.'
              : 'Sign in to BOJ to see your submissions.',
        );
        note.textContent = `Updated ${new Date().toLocaleTimeString()}`;
      } catch (e) {
        body.replaceChildren(`Could not read the status page: ${e.message}`);
      }
      onLoad?.(rows ?? []);
      if (rows?.some((r) => r.pending) && Date.now() < until) timer = setTimeout(read, POLL_MS);
    }
    function refresh() {
      until = Date.now() + POLL_FOR_MS;
      return read();
    }
    refresh();
    return { refresh };
  }

  return { mount };
})();
