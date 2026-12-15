// The status line under the editor card: when the code was last saved, the cursor position.
// Dragging it sets the editor's height (kept for every problem in "editorHeight"); until
// then, and after a double-click, it is half the window's height.
// editor-frame.js places it and makes the editor resizable once the editor is found.
BOJ.editorStatus = (() => {
  const { el, ago } = BOJ.dom;

  const status = el(
    'div',
    {
      display: 'flex',
      justifyContent: 'space-between',
      gap: '12px',
      padding: '3px 10px',
      color: '#777',
      font: '12px sans-serif',
      position: 'relative',
    },
    { id: 'boj-editor-status' },
  );
  const saved = el('span');
  const cursor = el('span');
  // A grip in the middle shows the line can be dragged.
  const grip = el('span', {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: '28px',
    height: '4px',
    transform: 'translate(-50%, -50%)',
    borderTop: '1px solid #bbb',
    borderBottom: '1px solid #bbb',
    pointerEvents: 'none',
  });
  status.append(saved, grip, cursor);

  let savedAt = null;
  const showSaved = () => {
    saved.textContent = savedAt ? `Saved · ${ago(savedAt)}` : '';
  };
  setInterval(showSaved, 30000);
  const setSaved = (at) => {
    savedAt = at;
    showSaved();
  };
  BOJ.page.onCursor(({ line, col }) => {
    cursor.textContent = `Ln ${line}, Col ${col}`;
  });

  const MIN_HEIGHT = 120;
  const MAX_HEIGHT = 3000;
  // CodeMirror measures itself again on a window resize event.
  const DEFAULT_HEIGHT = '50vh';
  const setHeight = (editor, px) => {
    editor.style.height = px ? `${px}px` : DEFAULT_HEIGHT;
    dispatchEvent(new Event('resize'));
  };
  function resizable(editor) {
    Object.assign(status.style, { cursor: 'row-resize', userSelect: 'none', touchAction: 'none' });
    status.title = 'Drag to resize the editor · double-click to reset';
    setHeight(editor, null);
    chrome.storage.local.get('editorHeight').then(({ editorHeight }) => {
      if (editorHeight) setHeight(editor, editorHeight);
    });
    status.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      status.setPointerCapture(e.pointerId);
      const startY = e.clientY;
      const start = editor.getBoundingClientRect().height;
      let height = start;
      let frame = 0;
      const move = (m) => {
        height = Math.round(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, start + m.clientY - startY)));
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => setHeight(editor, height));
      };
      status.addEventListener('pointermove', move);
      status.addEventListener(
        'pointerup',
        () => {
          cancelAnimationFrame(frame);
          setHeight(editor, height);
          status.removeEventListener('pointermove', move);
          if (height !== start) chrome.storage.local.set({ editorHeight: height });
        },
        { once: true },
      );
    });
    status.ondblclick = () => {
      setHeight(editor, null);
      chrome.storage.local.remove('editorHeight');
    };
  }

  // element: the line itself; setSaved(at): when the code was last saved;
  // resizable(editor): the line drags the editor's height.
  return { element: status, setSaved, resizable };
})();
