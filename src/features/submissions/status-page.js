// My submissions to a problem, read from BOJ's status page (채점 현황). Fetched, not framed:
// BOJ's pages refuse to be framed.
BOJ.statusPage = (() => {
  // Still in the queue or being judged.
  const PENDING = /기다리는 중|준비 중|채점 중|컴파일 중|Waiting|Preparing|Judging|Compiling/i;
  // The verdict's colour, from BOJ's class on it (BOJ's own colours).
  const COLORS = [
    [/result-ac\b/, '#009874'],
    [/result-(pac|partial)/, '#efc050'],
    [/result-(wait|rejudge|compile|judging)/, '#e67e22'],
    [/result-ce\b/, '#0f4c81'],
    [/result-(del|nojudge|no-judge)/, '#777'],
    [/result-/, '#dd4124'],
  ];

  // The signed-in user, from BOJ's top bar ('' when signed out).
  const user = () => document.querySelector('a.username')?.textContent.trim() ?? '';
  const statusUrl = (id) => {
    const u = user();
    return `/status?problem_id=${id}${u ? `&user_id=${encodeURIComponent(u)}` : ''}&from_mine=1`;
  };

  // -> [{ id, result, explain, percent, accepted, color, pending, links, memory, time, language, at }],
  //    newest first.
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
      const errorKind = /(?:런타임 에러|Runtime Error)\s*\(([^)]+)\)/i.exec(text(result))?.[1].trim();
      return {
        id: text(cells[0]),
        result: text(result),
        // a runtime error's explanation; the percent judged while it is being judged
        explain: errorKind ? BOJ.runtimeErrors.explain(errorKind) : '',
        percent: Number(/(\d+)\s*%/.exec(text(result))?.[1] ?? NaN),
        accepted: /result-ac\b/.test(cls),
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

  return { user, statusUrl, load };
})();
