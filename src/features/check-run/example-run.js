// "Run" button (above the editor): compiles (C / C++) or interprets (Python) the editor's code, runs it on the problem's examples plus
// my own cases (custom-tests.js) and judges the output.
BOJ.exampleRun = (() => {
  const { el } = BOJ.dom;
  const { show, text, errorBox, heading, chips } = BOJ.resultBox;

  // BOJ ignores trailing spaces on each line and trailing blank lines.
  const normalize = (s) =>
    s
      .replace(/\r/g, '')
      .split('\n')
      .map((l) => l.trimEnd())
      .join('\n')
      .replace(/\n+$/, '');

  const failed = (r) => !!(r.timeout || r.error || r.exitCode);

  // r: one run's result; expected: the expected output, or null to just run and show.
  // -> { good, title (the verdict as a heading), text (details for this case) }
  function judge(r, expected) {
    if (r.timeout)
      return { good: false, title: 'Time Limit Exceeded', text: `Time limit exceeded (${r.timeoutMs / 1000}s)` };
    if (r.error) {
      const at = r.where?.find((f) => f.line);
      return { good: false, title: 'Runtime Error', text: r.error + (at ? ` · line ${at.line}` : '') };
    }
    if (r.exitCode) return { good: false, title: 'Runtime Error', text: `Runtime error (exit code ${r.exitCode})` };
    if (expected == null) return { good: true, title: 'Finished', text: '' };
    if (normalize(r.stdout ?? '') === normalize(expected)) return { good: true, title: 'Accepted', text: '' };
    return { good: false, title: 'Wrong Answer', text: '' };
  }

  // The problem's examples plus my own cases. A case with an empty expected output is
  // just run and shown, not judged (output: null). When the problem can't be loaded, my own
  // cases still run: { cases, problemError }.
  async function collectCases() {
    let samples = [];
    let problemError = null;
    try {
      samples = await BOJ.problem.samples();
    } catch (e) {
      problemError = e.message;
    }
    await BOJ.customTestsEditor.flush(); // what was just typed in the Testcase tab
    // Named as in the Testcase tab: Case 1 … the problem's, then mine (blank ones skipped,
    // keeping their numbers).
    const mine = (await BOJ.customTests.load()).map((t, i) => ({ ...t, name: `Case ${samples.length + i + 1}` }));
    const cases = [
      ...samples.map((s, i) => ({ ...s, name: `Case ${i + 1}` })),
      ...BOJ.customTests
        .filled(mine)
        .map((t) => ({ input: t.input, output: t.output.trim() ? t.output : null, name: t.name })),
    ];
    return { cases, problemError };
  }

  // An icon only (its label shows "Running…" while it runs).
  const run = BOJ.editorFrame.addButton('', {
    icon: BOJ.dom.ICONS.run,
    title: 'Run the examples',
    shortcut: { key: "'", code: 'Quote' },
    side: 'action',
    order: 1,
  });
  run.id = 'boj-run';
  BOJ.codeJob.attach(run, 'Running…', async (lang, code, secs, request) => {
    const { cases: samples, problemError } = await collectCases();
    const problemNote = problemError
      ? [text(`Could not load the problem's examples, so only your own were run: ${problemError}`, '#b26a00')]
      : [];
    if (samples.length === 0) {
      show([...problemNote, text('There are no examples to run. Add your own in the Testcase tab.', '#b26a00')]);
      return;
    }
    const res = await request('run-samples', { inputs: samples.map((s) => s.input) });
    BOJ.diagnostics.mark(res.output);
    // Keep a draft snapshot of every run (drafts.js), labeled with its result.
    const snapshot = (note) =>
      document.dispatchEvent(new CustomEvent('boj-panel-snapshot', { detail: { code, note } }));
    if (!res.ok) {
      const failure = lang.runtime === 'python' ? 'Syntax Error' : 'Compile Error';
      snapshot(failure);
      show([heading(failure, '#d93025', lang.label), errorBox(BOJ.diagnostics.render(res.output.trimEnd()))]);
      return;
    }

    const verdicts = res.results.map((r, i) => judge(r, samples[i].output));
    const judged = samples.filter((s) => s.output != null).length;
    const passed = verdicts.filter((v, i) => v.good && samples[i].output != null).length;
    // Cases without an expected output count only if they crashed or timed out.
    const failedUnjudged = res.results.some((r, i) => samples[i].output == null && failed(r));
    const all = passed === judged && !failedUnjudged;
    snapshot(`examples ${passed}/${judged}${all ? ' ✓' : ''}`);

    // Heading: the verdict of the first case that went wrong (else Accepted), then the longest
    // run time.
    const firstBad = verdicts.findIndex((v) => !v.good);
    const title = firstBad < 0 ? (judged ? 'Accepted' : 'Finished') : verdicts[firstBad].title;
    const runtime = Math.max(0, ...res.results.map((r) => r.ms ?? 0));
    const details = `Runtime: ${runtime} ms · ${lang.label} · ${secs()}s`;
    // One case at a time behind chips (✓ green, ✕ red, ▶ ran without an expected output);
    // the first case that went wrong is shown first.
    const holder = el('div');
    const items = res.results.map((r, i) => ({
      label: samples[i].name,
      status: !verdicts[i].good ? 'bad' : samples[i].output == null ? 'ran' : 'good',
    }));
    const pick = (i) =>
      holder.replaceChildren(
        chips(items, i, pick),
        BOJ.runReport.caseBox(samples[i], res.results[i], verdicts[i], lang.file),
      );
    pick(Math.max(0, firstBad));
    const warnings = res.output?.trim() ? BOJ.diagnostics.render(res.output.trimEnd()) : [];
    show([heading(title, all ? '#2e9e4f' : '#d93025', details), ...problemNote, holder, ...warnings]);
  });

  return { start: () => run.click() };
})();
