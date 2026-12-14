// "Run examples" button: compiles (C / C++) or interprets (Python) the editor's code, runs it on the problem's examples plus
// my own cases (custom-tests.js) and judges the output.
BOJ.exampleRun = (() => {
  const { show, text, bold } = BOJ.resultBox;

  // BOJ ignores trailing spaces on each line and trailing blank lines.
  const normalize = (s) => s.replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').replace(/\n+$/, '');

  const failed = (r) => !!(r.timeout || r.error || r.exitCode);

  // r: one run's result; expected: the expected output, or null to just run and show.
  function judge(r, expected) {
    if (r.timeout) return { good: false, text: `Time limit exceeded (${r.timeoutMs / 1000}s)` };
    if (r.error) {
      const at = r.where?.find((f) => f.line);
      return { good: false, text: r.error + (at ? ` · line ${at.line}` : '') };
    }
    if (r.exitCode) return { good: false, text: `Runtime error (exit code ${r.exitCode})` };
    if (expected == null) return { good: true, text: `Finished · ${r.ms}ms` };
    if (normalize(r.stdout ?? '') === normalize(expected)) return { good: true, text: `Correct · ${r.ms}ms` };
    return { good: false, text: `Wrong · ${r.ms}ms` };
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
    const cases = [
      ...samples.map((s, i) => ({ ...s, name: `Example ${i + 1}` })),
      ...BOJ.customTests.filled(await BOJ.customTests.load())
        .map((t, i) => ({ input: t.input, output: t.output.trim() ? t.output : null, name: `My example ${i + 1}` })),
    ];
    return { cases, problemError };
  }

  const run = BOJ.toolbar.addButton('Run examples', { key: "'", code: 'Quote' });
  BOJ.codeJob.attach(run, 'Running…', async (lang, code, secs, request) => {
    const { cases: samples, problemError } = await collectCases();
    const problemNote = problemError ? [text(`Could not load the problem's examples, so only your own were run: ${problemError}`, '#b26a00')] : [];
    if (samples.length === 0) {
      show([...problemNote, text('There are no examples to run. Add your own with "+ Example".', '#b26a00')]);
      return;
    }
    const res = await request('run-samples', { inputs: samples.map((s) => s.input) });
    // Keep a draft snapshot of every run (drafts.js), labeled with its result.
    const snapshot = (note) => document.dispatchEvent(new CustomEvent('boj-panel-snapshot', { detail: { code, note } }));
    if (!res.ok) {
      const failure = lang.runtime === 'python' ? 'Syntax error' : 'Compile error';
      snapshot(failure);
      show([bold(text(`✗ ${failure} · ${lang.label}`, '#c62828')), ...BOJ.diagnostics.render(res.output.trimEnd())]);
      return;
    }

    const verdicts = res.results.map((r, i) => judge(r, samples[i].output));
    const judged = samples.filter((s) => s.output != null).length;
    const passed = verdicts.filter((v, i) => v.good && samples[i].output != null).length;
    // Cases without an expected output count only if they crashed or timed out.
    const failedUnjudged = res.results.some((r, i) => samples[i].output == null && failed(r));
    const all = passed === judged && !failedUnjudged;
    snapshot(`examples ${passed}/${judged}${all ? ' ✓' : ''}`);

    const summary = text(`${all ? '✓' : '✗'} ${passed} of ${judged} examples correct${judged < samples.length ? ` (+ ${samples.length - judged} output-only)` : ''} · ${lang.label} · ${secs()}s`,
      all ? '#2e7d32' : '#c62828');
    const cases = res.results.map((r, i) => BOJ.runReport.caseBox(samples[i], r, verdicts[i], lang.file));
    const warnings = res.output?.trim() ? BOJ.diagnostics.render(res.output.trimEnd()) : [];
    show([bold(summary), ...problemNote, ...cases, ...warnings]);
  });

  return { start: () => run.click() };
})();
