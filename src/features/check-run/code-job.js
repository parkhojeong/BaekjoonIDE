// A button above the editor that does something with the editor's code through the in-browser
// compiler or interpreter (Run). One job at a time: while one runs, all job buttons are
// disabled.
BOJ.codeJob = (() => {
  const { show, text } = BOJ.resultBox;
  const buttons = [];

  // Shared steps: language + code, busy state, loading hint, error report.
  // work(lang, code, secs, request): lang from language.js; secs() = seconds elapsed so
  // far; request(type, extra) asks the offscreen document to check or run the code.
  async function run(button, busyText, work) {
    const lang = BOJ.language.runtime();
    if (!lang) {
      show([text('Only C, C++, Python 3 and Java are supported.', '#b26a00')]);
      return;
    }
    const code = await BOJ.page.getSource();
    if (code == null) {
      show([text('The code editor was not found.', '#c62828')]);
      return;
    }
    const label = BOJ.editorFrame.getLabel(button);
    for (const b of buttons) b.disabled = true;
    BOJ.editorFrame.setLabel(button, busyText);
    // The wait message says "loading" only when the runtime really has to load first.
    let warm = false;
    chrome.runtime.sendMessage({ type: 'runtime-status', runtime: lang.runtime }).then(
      (status) => {
        warm = !!status?.warm;
      },
      () => {},
    );
    const slow = setTimeout(() => {
      show([text(warm ? busyText : 'Loading the runtime… (takes a few seconds the first time)')]);
    }, 800);
    const started = performance.now();
    const request = (type, extra) =>
      chrome.runtime.sendMessage({
        type,
        code,
        runtime: lang.runtime,
        cxx: lang.cxx,
        std: lang.std,
        ...extra,
      });
    try {
      await work(lang, code, () => ((performance.now() - started) / 1000).toFixed(1), request);
    } catch (e) {
      show([text(`Could not run: ${e.message}`, '#c62828')]);
    } finally {
      clearTimeout(slow);
      for (const b of buttons) b.disabled = false;
      BOJ.editorFrame.setLabel(button, label);
    }
  }

  function attach(button, busyText, work) {
    buttons.push(button);
    button.onclick = () => run(button, busyText, work);
  }

  return { attach };
})();
