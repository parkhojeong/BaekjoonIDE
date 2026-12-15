// The Notes tab of the problem panel: a sketch pad (Excalidraw, in an iframe: sketch.html)
// above a text box, for working the problem out. Both are saved per problem a moment after
// each change: the text here (notes-store.js), the sketch by its own page (sketch-frame.js).
//
// The line between the two can be dragged to make the sketch taller or shorter (kept in
// chrome.storage.local "notesSketchHeight"); a double click puts it back.
BOJ.notes = (() => {
  const { el } = BOJ.dom;
  const DEFAULT_HEIGHT = 420;
  const clampHeight = (h) => Math.round(Math.min(1200, Math.max(160, h)));

  // mount(container) -> { open }: the tab is built the first time it is opened.
  function mount(container) {
    let built = null;
    const open = () => {
      built ??= build(container);
    };
    return { open };
  }

  async function build(container) {
    const [notes, { notesSketchHeight }] = await Promise.all([
      BOJ.notesStore.load(),
      chrome.storage.local.get({ notesSketchHeight: DEFAULT_HEIGHT }),
    ]);
    let height = clampHeight(notesSketchHeight);

    const status = el(
      'div',
      { font: '11px sans-serif', color: '#999', textAlign: 'right', marginTop: '4px' },
      { id: 'boj-notes-status' },
    );
    const showSaved = (at) => {
      status.textContent = at
        ? `Saved ${new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        : '';
    };
    showSaved(notes.at);

    // The text: saved a moment after the last change, and right away when the page is left.
    let timer = 0;
    const save = () => {
      clearTimeout(timer);
      timer = 0;
      notes.at = Date.now();
      BOJ.notesStore.save(notes);
      showSaved(notes.at);
    };
    const changed = () => {
      status.textContent = 'Saving…';
      clearTimeout(timer);
      timer = setTimeout(save, 500);
    };
    addEventListener('pagehide', () => {
      if (timer) save();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && timer) save();
    });

    const sketch = el(
      'iframe',
      {
        display: 'block',
        width: '100%',
        boxSizing: 'border-box',
        border: '1px solid #ddd',
        borderRadius: '6px',
      },
      {
        id: 'boj-sketch',
        title: 'Sketch',
        src: chrome.runtime.getURL(`src/features/notes/sketch.html?id=${encodeURIComponent(BOJ.problem.id)}`),
      },
    );
    // The sketch saves itself and says when.
    addEventListener('message', (e) => {
      if (e.source !== sketch.contentWindow) return;
      if (e.data?.type === 'boj-sketch-changed') status.textContent = 'Saving…';
      if (e.data?.type === 'boj-sketch-saved') showSaved(e.data.at);
    });

    const text = el(
      'textarea',
      {
        display: 'block',
        width: '100%',
        boxSizing: 'border-box',
        resize: 'none',
        padding: '8px 10px',
        border: '1px solid #ddd',
        borderRadius: '6px',
        outline: 'none',
        font: '13px/1.5 Menlo, Consolas, monospace',
        color: '#222',
        background: '#fff',
      },
      {
        id: 'boj-notes-text',
        value: notes.text,
        spellcheck: false,
        placeholder: 'Ideas, complexity, edge cases…',
      },
    );
    text.addEventListener('input', () => {
      notes.text = text.value;
      changed();
    });
    text.addEventListener('keydown', (e) => {
      // Tab indents instead of leaving the box.
      if (e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        text.setRangeText('    ', text.selectionStart, text.selectionEnd, 'end');
        text.dispatchEvent(new Event('input'));
      }
      if (e.key !== 'Escape') e.stopPropagation();
    });

    // The text box takes the rest of the screen below the sketch.
    const layout = () => {
      sketch.style.height = `${height}px`;
      text.style.height = `max(120px, calc(100vh - ${height + 140}px))`;
    };

    // The line between the sketch and the text. While dragging, the iframe would take the
    // pointer events, so it ignores them.
    const handle = el(
      'div',
      {
        height: '12px',
        cursor: 'row-resize',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      },
      { id: 'boj-notes-divider', title: 'Drag to resize · double-click to reset' },
    );
    handle.append(el('span', { width: '36px', height: '3px', borderRadius: '2px', background: '#ccc' }));
    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      sketch.style.pointerEvents = 'none';
      const startY = e.clientY;
      const start = height;
      let frame = 0;
      const move = (m) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          height = clampHeight(start + m.clientY - startY);
          layout();
        });
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener(
        'pointerup',
        () => {
          handle.removeEventListener('pointermove', move);
          sketch.style.pointerEvents = '';
          chrome.storage.local.set({ notesSketchHeight: height });
        },
        { once: true },
      );
    });
    handle.ondblclick = () => {
      height = DEFAULT_HEIGHT;
      layout();
      chrome.storage.local.set({ notesSketchHeight: height });
    };

    layout();
    container.replaceChildren(sketch, handle, text, status);
    return { sketch, text };
  }

  return { mount };
})();
