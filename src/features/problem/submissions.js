// The Submissions view of the problem panel (panel.js): my submissions to this problem, read
// from BOJ's status page (채점 현황). Fetched, not framed: BOJ's pages refuse to be framed.
// While one is still being judged it is read again every few seconds, for a while.
BOJ.submissions = (() => {
  const { el } = BOJ.dom;
  // Still in the queue or being judged.
  const PENDING = /기다리는 중|준비 중|채점 중|컴파일 중|Waiting|Preparing|Judging|Compiling/i;
  // The verdict's colour, from BOJ's class on it (BOJ's own colours).
  const COLORS = [
    [/result-ac\b/, '#009874'], [/result-(pac|partial)/, '#efc050'],
    [/result-(wait|rejudge|compile|judging)/, '#e67e22'], [/result-ce\b/, '#0f4c81'],
    [/result-(del|nojudge|no-judge)/, '#777'], [/result-/, '#dd4124'],
  ];
  const POLL_MS = 2000;
  const POLL_FOR_MS = 10 * 60 * 1000;

  // The signed-in user, from BOJ's top bar ('' when signed out).
  const user = () => document.querySelector('a.username')?.textContent.trim() ?? '';
  const statusUrl = (id) => {
    const u = user();
    return `/status?problem_id=${id}${u ? `&user_id=${encodeURIComponent(u)}` : ''}&from_mine=1`;
  };

  // -> [{ id, result, color, pending, links, memory, time, language, at }], newest first.
  async function load(id) {
    const res = await fetch(statusUrl(id), { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const table = doc.querySelector('#status-table');
    if (!table) throw new Error('the status table (#status-table) was not found');
    const text = (node) => node?.textContent.trim().replace(/\s+/g, ' ') ?? '';
    return [...table.querySelectorAll('tbody tr')].map((row) => {
      const cells = row.querySelectorAll('td');
      const result = row.querySelector('td.result') ?? cells[3];
      const verdict = result?.querySelector('.result-text') ?? result;
      const style = verdict?.querySelector('[style*="color"]')?.style.color;
      const cls = verdict?.className ?? '';
      const when = row.querySelector('a[data-timestamp], a.real-time-update') ?? cells[8];
      return {
        id: text(cells[0]),
        result: text(result),
        color: style || COLORS.find(([re]) => re.test(cls))?.[1] || '#333',
        pending: PENDING.test(text(result)),
        links: [...(result?.querySelectorAll('a[href]') ?? [])].map((a) => a.getAttribute('href')),
        memory: text(row.querySelector('td.memory') ?? cells[4]),
        time: text(row.querySelector('td.time') ?? cells[5]),
        language: text(cells[6]),
        at: when?.getAttribute('title') || text(when),
      };
    });
  }

  const link = (textContent, href) => el('a', { color: '#0076c0' }, { textContent, href, target: '_blank', rel: 'noopener' });

  function table(rows) {
    const t = el('table', { width: '100%', borderCollapse: 'collapse', font: '13px sans-serif' });
    const cell = (tag, content, style) => {
      const c = el(tag, { padding: '7px 8px', textAlign: 'left', borderBottom: '1px solid #eee', whiteSpace: 'nowrap', ...style });
      c.append(content);
      return c;
    };
    const head = el('tr');
    for (const h of ['#', 'Result', 'Memory', 'Time', 'Language', 'Submitted']) head.append(cell('th', h, { color: '#777', fontWeight: 'normal' }));
    t.append(head);
    for (const r of rows) {
      const tr = el('tr');
      const result = el('span', { color: r.color, fontWeight: '600', whiteSpace: 'normal' }, { textContent: r.result });
      const resultCell = cell('td', result, { whiteSpace: 'normal' });
      for (const href of r.links) resultCell.append(' ', link('↗', href));
      const unit = (v, u) => (/^\d+$/.test(v) ? `${v} ${u}` : v);
      tr.append(cell('td', r.id ? link(r.id, `/source/${r.id}`) : ''), resultCell,
        cell('td', unit(r.memory, 'KB')), cell('td', unit(r.time, 'ms')), cell('td', r.language, { whiteSpace: 'normal' }), cell('td', r.at, { color: '#777' }));
      t.append(tr);
    }
    return t;
  }

  // Shows the list in container. onLoad(rows) after every read.
  // -> { refresh } (reads again and keeps following a pending submission).
  function mount(container, id, onLoad) {
    let timer = 0;
    let until = 0;
    const header = el('div', { display: 'flex', alignItems: 'center', gap: '10px', margin: '4px 0 10px', font: '13px sans-serif', color: '#777' });
    const body = el('div', null, { textContent: 'Loading…' });
    container.replaceChildren(header, body);
    const refreshButton = el('button', { border: 'none', background: 'none', color: '#999', cursor: 'pointer', fontSize: '14px' },
      { textContent: '↻', title: 'Read again', onclick: () => refresh() });
    const note = el('span');
    header.append(note, refreshButton, el('span', { flex: '1' }), link('Open 채점 현황', statusUrl(id)));

    async function read() {
      clearTimeout(timer);
      let rows = null;
      try {
        rows = await load(id);
        body.replaceChildren(rows.length ? table(rows)
          : user() ? 'No submissions to this problem yet.' : 'Sign in to BOJ to see your submissions.');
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
