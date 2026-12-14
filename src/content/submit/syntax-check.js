// "Check syntax" button: sends the editor's code to the in-browser clang or Python (background
// service worker -> offscreen document -> worker) and lists the diagnostics.
(() => {
  const { show, text, bold } = BOJ.resultBox;

  const check = BOJ.toolbar.addButton('Check syntax', { key: ';', code: 'Semicolon' });
  BOJ.codeJob.attach(check, 'Checking…', async (lang, code, secs, request) => {
    const { ok, output } = await request('syntax-check');
    const header = ok
      ? text(`✓ No syntax errors · ${lang.label} · ${secs()}s`, '#2e7d32')
      : text(`✗ Errors found · ${lang.label} · ${secs()}s`, '#c62828');
    show([bold(header), ...(output.trim() ? BOJ.diagnostics.render(output.trimEnd()) : [])]);
  });
})();
