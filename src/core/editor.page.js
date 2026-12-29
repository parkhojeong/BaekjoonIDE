// Runs in the page's own JS world (manifest "world": "MAIN"), where the CodeMirror editor
// lives. Answers the content scripts' requests (page-bridge.js).
(() => {
  const editor = () => document.querySelector('.CodeMirror')?.CodeMirror;
  const textarea = () => document.querySelector('textarea#source, textarea[name="source"]');

  // Hand over the current source code.
  document.addEventListener('boj-panel-get-source', () => {
    const source = editor()?.getValue() ?? textarea()?.value ?? null;
    document.dispatchEvent(new CustomEvent('boj-panel-source', { detail: source }));
  });

  // Replace the editor contents (restoring a draft, applying a template).
  document.addEventListener('boj-panel-set-source', (e) => {
    const cm = editor();
    if (cm) cm.setValue(e.detail);
    else if (textarea()) textarea().value = e.detail;
  });

  // Move the editor cursor to a position (a diagnostic, a stack frame).
  document.addEventListener('boj-panel-goto', (e) => {
    const cm = editor();
    if (!cm) return;
    const { line, col } = e.detail;
    cm.focus();
    cm.setCursor({ line: line - 1, ch: Math.max(0, col - 1) });
    cm.scrollIntoView(null, 120);
  });

  // Compiler messages shown in the editor: the line tinted, its number in red or amber, the
  // word at the column underlined (hover for the message). They go away at the next edit.
  let marked = [];
  const clearMarks = () => {
    for (const undo of marked) undo();
    marked = [];
  };
  document.addEventListener('boj-panel-marks', (e) => {
    const cm = editor();
    if (!cm) return;
    clearMarks();
    cm.operation(() => {
      for (const { line, col, severity, message } of e.detail) {
        const at = line - 1;
        if (at < 0 || at >= cm.lineCount()) continue;
        const kind = severity === 'error' ? 'error' : 'warning';
        const handle = cm.addLineClass(at, 'background', `boj-line-${kind}`);
        cm.addLineClass(handle, 'gutter', `boj-gutter-${kind}`);
        const word = cm.findWordAt({ line: at, ch: Math.max(0, col - 1) });
        const empty = word.anchor.ch === word.head.ch;
        const text = cm.markText(
          empty ? { line: at, ch: 0 } : word.anchor,
          empty ? { line: at, ch: cm.getLine(at).length } : word.head,
          { className: `boj-mark-${kind}`, title: message },
        );
        marked.push(() => {
          cm.removeLineClass(handle, 'background', `boj-line-${kind}`);
          cm.removeLineClass(handle, 'gutter', `boj-gutter-${kind}`);
          text.clear();
        });
      }
    });
  });

  // Report edits (debounced) so they can be autosaved, and the cursor position.
  (async () => {
    let cm = editor();
    for (let i = 0; i < 50 && !cm; i++) {
      await new Promise((r) => setTimeout(r, 100));
      cm = editor();
    }
    if (!cm) return;
    let timer = null;
    cm.on('change', () => {
      if (marked.length) clearMarks();
      clearTimeout(timer);
      timer = setTimeout(() => {
        document.dispatchEvent(new CustomEvent('boj-panel-code-changed', { detail: cm.getValue() }));
      }, 500);
    });
    const reportCursor = () => {
      const { line, ch } = cm.getCursor();
      document.dispatchEvent(new CustomEvent('boj-panel-cursor', { detail: { line: line + 1, col: ch + 1 } }));
    };
    cm.on('cursorActivity', reportCursor);

    // Tab on a selection indents its lines, as Shift-Tab takes the indent off: BOJ's own Tab
    // types spaces in place of the selection, deleting it. With nothing selected, BOJ's Tab.
    // Below the keymaps added later (the completion list's Tab comes first).
    const pass = window.CodeMirror?.Pass ?? cm.constructor.Pass;
    cm.addKeyMap({ Tab: (c) => (c.somethingSelected() ? c.indentSelection('add') : pass) }, true);
    reportCursor();
  })();
})();
