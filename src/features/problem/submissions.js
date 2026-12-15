// The Submissions view of the problem panel (panel.js): my submissions to this problem, read
// from BOJ's status page (채점 현황). Fetched, not framed: BOJ's pages refuse to be framed.
// While one is still being judged it is read again every few seconds, for a while.
//
// Under a runtime error it says what the error means (BOJ shows only its kind, e.g.
// "런타임 에러 (OutOfBounds)"). Next to a wrong verdict it shows how far judging had got
// before it failed ("73%"), as seen while it was being followed here; kept in
// chrome.storage.local "judgedPercent" (submission id -> percent, the last 100).
BOJ.submissions = (() => {
  const { el } = BOJ.dom;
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
  // What a runtime error's kind means, by kind as BOJ writes it.
  const RUNTIME_ERRORS = {
    // C / C++
    Segfault:
      'Segmentation fault: memory that is not yours (an index past the end, a null or freed pointer, or a recursion too deep)',
    OutOfBounds: 'An index outside an array or container (std::vector::at, std::string::at, …)',
    DivisionByZero: 'Division (or %) by zero',
    FloatingPointException: 'Floating point exception: usually integer division (or %) by zero',
    AssertionFailed: 'An assert failed',
    BusError: 'Bus error: a bad memory access, often a stack overflow from deep recursion',
    DoubleFree: 'Memory was freed twice (or corrupted)',
    InvalidPointer: 'free / delete of a pointer that was not allocated',
    InvalidNextSize: 'The heap was corrupted: a write past the end of an allocated block',
    MemoryCorruption: 'The heap was corrupted: a write past the end of an allocated block',
    CorruptedList: 'The heap was corrupted: a write past the end of an allocated block',
    WithoutReturning: 'A function that returns a value ended without return',
    PastTheEndIterator: 'An iterator moved past the end (or before the beginning) of a container',
    bad_alloc: 'std::bad_alloc: memory could not be allocated (too much, or a negative size)',
    bad_array_new_length: 'std::bad_array_new_length: new[] with a negative or too large size',
    out_of_range: 'std::out_of_range: at(), substr() or stoi() outside the valid range',
    length_error: 'std::length_error: a container grown past its maximum size (often a negative size)',
    invalid_argument: 'std::invalid_argument: stoi() / stol() of text that is not a number',
    IntegerOverflow: 'Signed integer overflow',
    AccessNullPointer: 'A null pointer was used',
    StackOverflow: 'Stack overflow: recursion too deep',
    // Python
    ValueError:
      'ValueError: a value of the right type but wrong content, e.g. int() of text that is not a number, or unpacking the wrong count',
    IndexError: 'IndexError: an index outside a list or string',
    KeyError: 'KeyError: a key that is not in the dict',
    TypeError: 'TypeError: an operation on the wrong type, e.g. str + int or calling None',
    NameError: 'NameError: a name that is not defined (a typo, or used before assignment)',
    ZeroDivisionError: 'ZeroDivisionError: division (or %) by zero',
    RecursionError: 'RecursionError: recursion too deep; raise the limit with sys.setrecursionlimit or loop instead',
    EOFError: 'EOFError: input() after the end of the input (reading more lines than there are)',
    AttributeError: 'AttributeError: a method or attribute the object does not have',
    UnboundLocalError: 'UnboundLocalError: a local variable used before assignment (missing global / nonlocal?)',
    ModuleNotFoundError: 'ModuleNotFoundError: a module BOJ does not have',
    ImportError: 'ImportError: a module or name that cannot be imported',
    OverflowError: 'OverflowError: a number too large (e.g. a float result)',
    MemoryError: 'MemoryError: out of memory',
    SyntaxError: 'SyntaxError: the code does not parse',
    IndentationError: 'IndentationError: inconsistent indentation',
    AssertionError: 'AssertionError: an assert failed',
    StopIteration: 'StopIteration: next() on an exhausted iterator',
    // Java / Kotlin
    NoSuchElement: 'java.util.NoSuchElementException: reading past the end of the input (Scanner / StringTokenizer)',
    InputMismatch: 'java.util.InputMismatchException: input of another type than read (e.g. nextInt() on text)',
    NumberFormat: 'java.lang.NumberFormatException: parsing text that is not a number (or out of range)',
    IndexOutOfBounds: 'java.lang.IndexOutOfBoundsException: an index outside a list',
    ArrayIndexOutOfBounds: 'java.lang.ArrayIndexOutOfBoundsException: an index outside an array',
    StringIndexOutOfBounds: 'java.lang.StringIndexOutOfBoundsException: an index outside a string',
    '/ by zero': 'java.lang.ArithmeticException: division (or %) by zero',
    Arithmetic: 'java.lang.ArithmeticException: e.g. division by zero',
    NullPointer: 'java.lang.NullPointerException: a null reference was used',
    NegativeArraySize: 'java.lang.NegativeArraySizeException: an array of negative size',
    ClassCast: 'java.lang.ClassCastException: a cast to a type the object is not',
    ConcurrentModification: 'java.util.ConcurrentModificationException: a collection changed while iterating over it',
    IllegalArgument: 'java.lang.IllegalArgumentException: an argument a method does not accept',
    IllegalState: 'java.lang.IllegalStateException: a call at the wrong time',
    EmptyStack: 'java.util.EmptyStackException: pop() / peek() on an empty Stack',
    UnsupportedOperation: 'java.lang.UnsupportedOperationException: e.g. add() to a list from List.of / Arrays.asList',
    FileNotFound: 'java.io.FileNotFoundException: opening a file; read System.in instead',
    IO: 'java.io.IOException',
    'main class Main': 'Could not find or load main class Main: the public class must be named Main',
    'No main': 'No main method: write public static void main(String[] args) in class Main',
    // JavaScript (node.js)
    StackSizeExceeded: 'RangeError: maximum call stack size exceeded (recursion too deep)',
    ENOENT: 'No such file: read the input from /dev/stdin',
  };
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
      const errorKind = /(?:런타임 에러|Runtime Error)\s*\(([^)]+)\)/i.exec(text(result))?.[1].trim();
      return {
        id: text(cells[0]),
        result: text(result),
        // a runtime error's explanation; the percent judged while it is being judged
        explain: errorKind ? (RUNTIME_ERRORS[errorKind] ?? '') : '',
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

  // The highest percent seen while each submission was judged; a finished one that is not
  // accepted gets it as lastPercent.
  const PERCENT_KEY = 'judgedPercent';
  async function rememberPercent(rows) {
    const seen = (await chrome.storage.local.get(PERCENT_KEY))[PERCENT_KEY] ?? {};
    let changed = false;
    for (const r of rows) {
      if (r.pending && r.percent >= 0 && r.percent > (seen[r.id] ?? -1)) {
        seen[r.id] = r.percent;
        changed = true;
      }
      if (!r.pending && !r.accepted && seen[r.id] !== undefined) r.lastPercent = seen[r.id];
    }
    if (changed) {
      const ids = Object.keys(seen)
        .sort((a, b) => b - a)
        .slice(0, 100);
      chrome.storage.local.set({ [PERCENT_KEY]: Object.fromEntries(ids.map((k) => [k, seen[k]])) });
    }
  }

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
        await rememberPercent(rows);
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
