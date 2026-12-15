// The frame around BOJ's code editor, which itself is left where it is:
//  - above it, apart: Run (an icon), and BOJ's own submit button moved next to it
//  - the editor as a card: a grey header (Auto on the left; Template, Drafts and the shortcut
//    list as icons on the right), the editor, the status line (editor-status.js)
//  - below that, the bottom panel (bottom-panel.js)
// Until the editor shows up (and on a page where it never does) the bar sits in the corner
// row and the panel above it, as a floating box.
BOJ.editorFrame = (() => {
  const { el, BUTTON_STYLE } = BOJ.dom;
  const status = BOJ.editorStatus.element;
  const panel = BOJ.bottomPanel.element;
  const { mod } = BOJ.toolbar;
  const LINE = '1px solid #ccc';

  // ------------------------------------------------------------ bar

  const bar = el(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      flexWrap: 'wrap',
      position: 'relative',
    },
    { id: 'boj-panel-code-buttons' },
  );
  const left = el('div', { display: 'flex', alignItems: 'center', gap: '6px', flex: '1' });
  const right = el('div', { display: 'flex', alignItems: 'center', gap: '4px' });
  bar.append(left, right);

  const actions = el('div', { display: 'flex', alignItems: 'center', gap: '6px' }, { id: 'boj-editor-actions' });

  const ICON_STYLE = { display: 'inline-flex', alignItems: 'center', gap: '5px' };
  const SIDE_STYLE = {
    // Run: larger, filled
    action: {
      padding: '7px 14px',
      borderRadius: '8px',
      border: '1px solid #d6d6d6',
      background: '#f2f2f2',
      fontWeight: '600',
    },
    // in the card's header: light
    left: { padding: '4px 10px', borderRadius: '6px', border: '1px solid transparent', background: 'none' },
    right: { padding: '5px 7px', borderRadius: '6px', border: '1px solid transparent', background: 'none' },
  };
  // icon: SVG markup drawn in currentColor, so dark mode inverts it like text.
  // shortcut: { key: ';', code: 'Semicolon' }; side: 'action' (above the card), 'left' or
  // 'right' (in its header); order: position within its side.
  function addButton(text, { icon, title, shortcut, side = 'left', order = 0 } = {}) {
    const b = el('button', { ...BUTTON_STYLE, ...ICON_STYLE, ...SIDE_STYLE[side], order: String(order) });
    if (side !== 'action') {
      b.onmouseenter = () => {
        b.style.background = 'rgba(127,127,127,.15)';
      };
      b.onmouseleave = () => {
        b.style.background = 'none';
      };
    }
    if (icon) b.insertAdjacentHTML('beforeend', icon);
    b.append(el('span', null, { className: 'boj-panel-label' }));
    setLabel(b, text);
    const name = title ?? text;
    b.title = shortcut ? `${name} (${mod}${shortcut.key})` : name;
    if (!text) b.ariaLabel = name;
    if (shortcut) BOJ.toolbar.addShortcut(b, shortcut.code);
    ({ action: actions, left, right })[side].append(b);
    return b;
  }
  const labelOf = (button) => button.querySelector('.boj-panel-label');
  const getLabel = (button) => labelOf(button).textContent;
  // An empty label is hidden, so an icon-only button has no gap after its icon.
  const setLabel = (button, text) => {
    labelOf(button).textContent = text;
    labelOf(button).style.display = text ? '' : 'none';
  };

  // Compiler messages marked in the editor (editor.page.js adds these classes).
  document.head.append(
    el('style', null, {
      textContent: `
    .CodeMirror .boj-line-error { background: rgba(229, 57, 53, .12); }
    .CodeMirror .boj-line-warning { background: rgba(245, 159, 0, .14); }
    .CodeMirror .boj-gutter-error .CodeMirror-linenumber { color: #e53935; font-weight: bold; }
    .CodeMirror .boj-gutter-warning .CodeMirror-linenumber { color: #d98200; font-weight: bold; }
    .CodeMirror .boj-mark-error { text-decoration: underline wavy #e53935; text-decoration-skip-ink: none; }
    .CodeMirror .boj-mark-warning { text-decoration: underline wavy #d98200; text-decoration-skip-ink: none; }
    .CodeMirror.boj-in-card { border: none !important; border-left: ${LINE} !important; border-right: ${LINE} !important; border-radius: 0 !important; }
  `,
    }),
  );

  // ------------------------------------------------------------ placement

  // The buttons and the panel wait in the corner until the editor is found.
  BOJ.toolbar.row.append(actions, bar);
  BOJ.toolbar.box.prepend(panel);

  function attach(editor) {
    const GREY = '#f4f4f5';
    actions.style.margin = '0 0 12px';
    Object.assign(bar.style, {
      padding: '5px 8px',
      border: LINE,
      borderBottom: '1px solid #e2e2e2',
      borderRadius: '8px 8px 0 0',
      background: GREY,
    });
    Object.assign(status.style, {
      border: LINE,
      borderTop: '1px solid #e2e2e2',
      borderRadius: '0 0 8px 8px',
      background: GREY,
    });
    editor.classList.add('boj-in-card');
    panel.style.margin = '14px 0 10px';
    editor.before(actions, bar);

    // BOJ's own submit button (제출) next to Run: the same element, moved, so it still submits
    // the form the way BOJ wants. A gap and BOJ's own colour keep it apart from Run; it has no
    // shortcut. Left where it is if it can't be found.
    const submit = editor.closest('form')?.querySelector('#submit_button');
    if (submit) {
      Object.assign(submit.style, { marginLeft: '10px', order: '10' });
      actions.append(submit);
    }
    editor.after(status);
    status.after(panel);
    BOJ.editorStatus.resizable(editor);

    // Every button of the extension is type="button" and marked data-boj-panel (dom.js).
    // Should one of them still submit BOJ's form, stop it: only BOJ's own submit button may
    // send the code.
    editor.closest('form')?.addEventListener(
      'submit',
      (e) => {
        if (e.submitter?.hasAttribute('data-boj-panel')) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
  }

  const findEditor = () => document.querySelector('.CodeMirror');
  if (findEditor()) attach(findEditor());
  else {
    const watch = new MutationObserver(() => {
      if (!findEditor()) return;
      watch.disconnect();
      attach(findEditor());
    });
    watch.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => watch.disconnect(), 15000);
  }

  // actions: the row above the card (Run, submit), for parts that are not buttons.
  return { addButton, getLabel, setLabel, actions };
})();
