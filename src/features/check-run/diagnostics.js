// Compiler output (or a Python syntax error): as clickable lines for the Test Result tab, and as
// marks in the editor.
BOJ.diagnostics = (() => {
  // "main.cpp:L:C: error: message" (or main.c, Main.py, Main.java)
  const LINE = /^(?:main\.cp?p?|Main\.py|Main\.java):(\d+):(\d+): (error|warning|note): ?(.*)/;

  // Turn the output into lines; message lines jump to the code.
  function render(output) {
    return output.split('\n').map((line) => {
      const node = BOJ.dom.el('div', null, { textContent: line || ' ' });
      const m = line.match(LINE);
      if (m) {
        node.style.color = { error: '#c62828', warning: '#b26a00', note: '#555' }[m[3]];
        if (m[3] !== 'note') node.style.fontWeight = 'bold';
        node.style.cursor = 'pointer';
        node.title = 'Click to go to this line';
        node.onclick = () => BOJ.page.goto(Number(m[1]), Number(m[2]));
      }
      return node;
    });
  }

  // Mark the errors and warnings in the editor (an empty or clean output clears the marks).
  function mark(output) {
    const marks = (output ?? '')
      .split('\n')
      .map((line) => line.match(LINE))
      .filter((m) => m && m[3] !== 'note')
      .map((m) => ({ line: Number(m[1]), col: Number(m[2]), severity: m[3], message: m[4] }));
    BOJ.page.mark(marks);
  }

  return { render, mark };
})();
