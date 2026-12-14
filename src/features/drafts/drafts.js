// Ties drafts and templates to the editor: adds the Drafts / Template buttons, offers the
// latest draft back when the page opens (or starts an empty editor from the template),
// then autosaves as you type and snapshots every example run.
(async () => {
  if (!BOJ.problem.valid) return;
  const { page, toast, draftStore: store, draftMenu: menu, codeTemplate } = BOJ;

  BOJ.toolbar.row.prepend(menu.button, codeTemplate.button);
  store.onSaved(menu.showSaved);

  // ------------------------------------------------------------ restore on open

  // The editor (CodeMirror) may not be there yet.
  let current = await page.getSource();
  for (let i = 0; i < 20 && current == null; i++) {
    await new Promise((r) => setTimeout(r, 250));
    current = await page.getSource();
  }
  if (current == null) return;

  const drafts = await store.load();
  const latest = drafts[0];
  if (latest?.code.trim() && latest.code !== current) {
    if (!current.trim()) {
      page.setSource(latest.code);
      toast(`Loaded your saved draft (${menu.timeText(latest.at)})`, [['Undo', () => page.setSource(current)]], menu.LOADED_MS);
    } else {
      toast(`You have a saved draft (${menu.timeText(latest.at)})`,
        [['Load', () => menu.restore(latest.code, 'Loaded the draft')], ['Close']]);
    }
  }
  menu.showSaved(drafts.length, latest?.at);

  // Nothing saved and an empty editor: start from the template.
  await codeTemplate.load();
  if (!current.trim() && !latest?.code.trim()) {
    const template = codeTemplate.forLanguage();
    if (template?.trim()) codeTemplate.apply(template);
  }

  // ------------------------------------------------------------ autosave

  page.onCodeChanged((code) => {
    if (!code.trim() || codeTemplate.isTemplate(code)) return; // never save an emptied editor or a bare template
    store.save({ code });
  });

  // Sent by example-run.js after each example run, with the result as a note.
  document.addEventListener('boj-panel-snapshot', (e) => {
    const { code, note } = e.detail;
    if (!code?.trim()) return;
    store.save({ code, kind: 'run', note });
  });
})();
