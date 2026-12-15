// How one example run is shown in the results box: input, outputs and, for a run that
// stopped abnormally, an IDE-style console.
BOJ.runReport = (() => {
  const { el } = BOJ.dom;
  const { text } = BOJ.resultBox;
  const RED = '#c62828';
  const PRE_STYLE = {
    margin: '4px 0 0',
    padding: '9px 12px',
    background: 'rgba(127,127,127,.12)',
    border: 'none',
    borderRadius: '8px',
    overflow: 'auto',
    font: '13px/1.5 Menlo, Consolas, monospace',
  };
  // A block's title: small, grey, not monospace.
  const label = (s) => el('div', { font: '12px sans-serif', color: '#777' }, { textContent: s });

  // A titled block of preformatted text.
  const block = (title, body) => {
    const wrap = el('div', { marginTop: '10px' });
    wrap.append(label(title), el('pre', { ...PRE_STYLE, maxHeight: '160px' }, { textContent: body }));
    return wrap;
  };

  // Exit codes/signals are what Linux would report for the same fault.
  const SIGNALS = [
    [/divide by zero|remainder by zero|integer overflow|unrepresentable/, 8, 'SIGFPE'],
    [/unreachable/, 6, 'SIGABRT'],
    [/./, 11, 'SIGSEGV'], // out-of-bounds memory, stack overflow, bad calls
  ];
  function exitLine(r) {
    if (r.timeout) return 'Process finished with exit code 137 (interrupted by signal 9:SIGKILL)';
    if (r.trap) {
      const [, num, name] = SIGNALS.find(([re]) => re.test(r.trap));
      return `Process finished with exit code ${128 + num} (interrupted by signal ${num}:${name})`;
    }
    return `Process finished with exit code ${r.exitCode}`;
  }

  // IDE-style console of a run that stopped abnormally: stdout as is, stderr in red, in the
  // order they were written; then, as a native run would end, the raw error with its stack
  // trace (frames jump to their line) and "Process finished with exit code ...".
  function consoleBlock(r, note, file) {
    const wrap = el('div', { marginTop: '10px' });
    wrap.append(label(`Console (in output order, stderr in red)${note}`));
    const pre = el('pre', { ...PRE_STYLE, maxHeight: '320px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' });
    const add = (t, color, onclick) => {
      const span = el('span', null, { textContent: t });
      if (color) span.style.color = color;
      if (onclick) {
        Object.assign(span.style, { cursor: 'pointer', textDecoration: 'underline' });
        span.title = 'Click to go to this line';
        span.onclick = onclick;
      }
      pre.append(span);
    };
    const parts = r.console?.length
      ? r.console
      : [
          { stream: 'stdout', text: r.stdout ?? '' },
          { stream: 'stderr', text: r.stderr ?? '' },
        ].filter((c) => c.text);
    for (const c of parts) add(c.text, c.stream === 'stderr' ? RED : null);
    const printed = parts.map((c) => c.text).join('');
    if (printed && !printed.endsWith('\n')) add('\n');

    if (r.trap) {
      add(`${r.trap}\n`, RED);
      for (const f of r.where ?? []) {
        add('    at ', RED);
        const label = `${f.func}${f.line ? ` (${file}:${f.line})` : ''}`;
        add(label, RED, f.line ? () => BOJ.page.goto(f.line) : null);
        add(f.repeat ? `  … repeated ${f.repeat - 1} more times${f.more ? ' (rest omitted)' : ''}\n` : '\n', RED);
      }
    }
    add(`\n${exitLine(r)}`, null);
    wrap.append(pre);
    requestAnimationFrame(() => {
      pre.scrollTop = pre.scrollHeight;
    });
    return wrap;
  }

  // One case. sample: { name, input, output (null = not judged) }; r: the run's result
  // from the runtime (src/runtimes); verdict: { good, text } (example-run.js); file: main.cpp / main.c.
  function caseBox(sample, r, verdict, file) {
    const expected = sample.output;
    const out = r.stdout ?? '';
    const box = el('div');
    // This case's own details: how it failed (the heading names only the first failure) and
    // its run time.
    const line = el('div', { font: '12px sans-serif', color: '#777' });
    if (verdict.text) line.append(el('span', { color: RED }, { textContent: verdict.text }));
    if (r.ms != null && !r.timeout) line.append(`${verdict.text ? ' · ' : ''}Runtime: ${r.ms} ms`);
    if (line.childNodes.length) box.append(line);
    const cut = (truncated) => (truncated ? ' (cut off after 1MB)' : '');
    box.append(block('Input', sample.input));
    if (r.timeout || r.error || r.exitCode) {
      // Stopped abnormally: like an IDE, one console with everything printed (stdout and
      // stderr in order) and how the process ended as its last line.
      box.append(consoleBlock(r, cut(r.stdoutTruncated || r.stderrTruncated), file));
      if (expected != null) box.append(block('Expected', expected));
      return box;
    }
    // Input, Stderr (debug prints), Output, Expected, one under another.
    if (r.stderr?.trim()) box.append(block(`Stderr${cut(r.stderrTruncated)}`, r.stderr));
    box.append(block(`Output${cut(r.stdoutTruncated)}`, out || '(no output)'));
    if (expected != null) box.append(block('Expected', expected));
    return box;
  }

  return { caseBox };
})();
