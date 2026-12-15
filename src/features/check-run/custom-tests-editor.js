// The Testcase tab of the bottom panel (bottom-panel.js): the problem's examples (read-only)
// and my own cases (custom-tests.js, saved as you type), one at a time behind a row of chips:
// Case 1 … Case n +, numbered on: the problem's examples first, then mine.
BOJ.customTestsEditor = (() => {
  const { el } = BOJ.dom;
  const panel = BOJ.bottomPanel;
  const store = BOJ.customTests;
  const { chips } = BOJ.resultBox;

  const tab = panel.addTab('examples', 'Testcase', {
    order: 1,
    onSelect: async ({ byUser }) => {
      await render();
      // Clicked: focus the case's input. (Not when it opens with the page: the focus stays.)
      if (byUser) tab.content.querySelector('textarea:not([readonly])')?.focus({ preventScroll: true });
    },
  });
  // The tab shows how many cases of my own there are.
  const updateCount = (tests) => {
    const n = store.filled(tests).length;
    tab.setLabel(n ? `Testcase (${n})` : 'Testcase');
  };
  store.load().then(updateCount);

  // A text box as tall as its text, up to a limit (then it scrolls). onInput: called with the
  // new text; none makes it read-only.
  const MAX_HEIGHT = 220;
  const area = (value, placeholder, onInput) => {
    const t = el(
      'textarea',
      {
        width: '100%',
        boxSizing: 'border-box',
        resize: 'none',
        overflowY: 'auto',
        padding: '6px 8px',
        font: '12px/1.45 Menlo, Consolas, monospace',
        border: '1px solid #ccc',
        borderRadius: '6px',
        background: onInput ? '#fff' : '#f7f7f7',
        color: '#222',
        display: 'block',
      },
      { value, placeholder, spellcheck: false, readOnly: !onInput, rows: 1 },
    );
    const fit = () => {
      t.style.height = 'auto';
      t.style.height = `${Math.min(MAX_HEIGHT, Math.max(36, t.scrollHeight + 2))}px`;
    };
    requestAnimationFrame(fit);
    t.addEventListener('input', () => {
      fit();
      onInput?.(t.value);
    });
    // Keep keystrokes here away from the editor's shortcuts (but ⌘' still runs).
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') e.stopPropagation();
    });
    return t;
  };
  // A label (with optional buttons on its right) over a field.
  const field = (label, box, actions = []) => {
    const wrap = el('div', { marginBottom: '10px' });
    const head = el('div', { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' });
    head.append(el('span', { color: '#666', fontSize: '12px', flex: '1' }, { textContent: label }), ...actions);
    wrap.append(head, box);
    return wrap;
  };
  const note = (text, color = '#888') => el('div', { color, fontSize: '12px' }, { textContent: text });

  // Which chip is selected, by what it shows: { kind: 'example' | 'case', index }.
  let selected = null;

  // Typing is saved shortly after it stops; flush() saves what is still waiting now (before
  // the tab is rebuilt from storage, and before a run reads the cases).
  let pending = null;
  const flush = async () => {
    const save = pending;
    pending = null;
    await save?.();
  };

  async function render() {
    await flush();
    let samples = [];
    let problemError = null;
    try {
      samples = await BOJ.problem.samples();
    } catch (e) {
      problemError = e.message;
    }
    const tests = await store.load();

    const items = [
      ...samples.map((s, i) => ({ kind: 'example', index: i, label: `Case ${i + 1}` })),
      ...tests.map((t, i) => ({ kind: 'case', index: i, label: `Case ${samples.length + i + 1}` })),
    ];
    let at = items.findIndex((it) => it.kind === selected?.kind && it.index === selected?.index);
    if (at < 0) at = 0;
    selected = items[at] ?? null;
    const select = async (i) => {
      await flush();
      selected = items[i];
      render();
    };

    const save = (then) =>
      store.save(tests).then(() => {
        updateCount(tests);
        then?.();
      });
    // Add a case (blank or a copy) and show it, with the cursor in its input.
    const addCase = (test) => {
      tests.push(test);
      selected = { kind: 'case', index: tests.length - 1 };
      save(() =>
        render().then(() => tab.content.querySelector('textarea:not([readonly])')?.focus({ preventScroll: true })),
      );
    };
    const removeCase = (i) => {
      tests.splice(i, 1);
      if (selected?.kind === 'case' && selected.index >= i)
        selected = { kind: 'case', index: Math.max(0, selected.index - 1) };
      save(() => render());
    };

    const plus = el(
      'button',
      {
        padding: '2px 10px',
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: '#888',
        font: '18px/1 sans-serif',
      },
      { textContent: '+', title: 'Add a case of your own', onclick: () => addCase({ input: '', output: '' }) },
    );
    const row = chips(
      items.map((it) =>
        it.kind === 'case' ? { label: it.label, onRemove: () => removeCase(it.index) } : { label: it.label },
      ),
      at,
      select,
      [plus],
    );

    const parts = [row];
    if (problemError) {
      const warn = note(`Could not load the problem's examples: ${problemError} `, '#b26a00');
      warn.append(
        el('a', null, { href: `/problem/${BOJ.problem.id}`, target: '_blank', textContent: 'Open the problem page' }),
      );
      warn.style.marginBottom = '8px';
      parts.push(warn);
    }

    if (!selected) {
      parts.push(note('No examples yet. Press + to add one.'));
    } else if (selected.kind === 'example') {
      const sample = samples[selected.index];
      parts.push(
        field('Input', area(sample.input, '')),
        field('Output', area(sample.output, '')),
        note("The problem's example (read-only)"),
      );
    } else {
      const test = tests[selected.index];
      let timer = null;
      const persist = () => {
        clearTimeout(timer);
        pending = () => {
          clearTimeout(timer);
          return save();
        };
        timer = setTimeout(flush, 300);
      };
      parts.push(
        field(
          'Input',
          area(test.input, 'Input data', (v) => {
            test.input = v;
            persist();
          }),
        ),
        field(
          'Expected output (optional)',
          area(test.output, 'Empty: just show the output', (v) => {
            test.output = v;
            persist();
          }),
        ),
        note("Saved as you type · runs together with the problem's examples"),
      );
    }
    tab.content.replaceChildren(...parts);
  }

  // Open from the start, so the examples are in view with the page. (Last: render() uses
  // everything above.)
  panel.open('examples');

  return { flush };
})();
