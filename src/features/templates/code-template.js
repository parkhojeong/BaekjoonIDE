// Template button (an icon above the editor): replaces the editor contents with the code template for the selected
// language (C / C++ / Java / Python; templates are edited in the extension settings).
BOJ.codeTemplate = (() => {
  const NOTICE_MS = 4000;
  let templates = { ...BOJ.templates.DEFAULTS };

  // Read the user's templates (again, to pick up edits made in the settings meanwhile).
  const load = async () => {
    templates = await BOJ.templates.load();
  };

  // The template for the selected language, or null when it has none.
  const forLanguage = () => {
    const kind = BOJ.language.templateKind();
    return kind ? templates[kind] : null;
  };
  const isTemplate = (code) => Object.values(templates).some((t) => t.trim() === code.trim());

  function apply(template) {
    BOJ.page.setSource(template);
    const lines = template.split('\n');
    // Cursor: the first blank line inside a block (the body of main), else the end of the
    // template.
    const depth = (i) => lines.slice(0, i).join('').split('{').length - lines.slice(0, i).join('').split('}').length;
    let line = lines.findIndex((l, i) => i > 0 && l.trim() === '' && depth(i) > 0);
    if (line < 0) line = lines.length - 1;
    BOJ.page.goto(line + 1, lines[line].length + 1);
  }

  const button = BOJ.editorFrame.addButton('', {
    icon: BOJ.dom.ICONS.template,
    title:
      "Template: replace the code with the selected language's template (can be undone · edit templates in the extension settings)",
    side: 'right',
    order: 1,
  });
  button.onclick = async () => {
    await load();
    const template = forLanguage();
    if (!template?.trim()) {
      BOJ.toast(
        'Pick C, C++, Java or Python to insert a template (an empty template is not inserted)',
        [['Close']],
        NOTICE_MS,
      );
      return;
    }
    const before = await BOJ.page.getSource();
    apply(template);
    if (before?.trim() && before.trim() !== template.trim()) {
      BOJ.toast('Replaced with the template', [['Undo', () => BOJ.page.setSource(before)]], NOTICE_MS);
    }
  };

  return { button, load, forLanguage, isTemplate, apply };
})();
