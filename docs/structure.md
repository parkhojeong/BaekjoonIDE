# Structure

The extension is loaded as it is, without a build step. The source is split by concern:

- `src/core/`: what the features of the submit page share (DOM helpers, the editor, the button row, the result box). It knows nothing about any feature.
- `src/features/<name>/`: one folder per feature, holding everything that feature needs. A feature uses `core`, and other features only where noted below.
- `src/runtimes/<language>/`: compiling, running and completing for one language. A runtime knows nothing about the page; it only answers requests.
- `src/background/`, `src/options/`: the service worker and the settings popup.

## Where code runs

| Place | Files | Can do |
| --- | --- | --- |
| Content scripts (isolated world) | `*.js` in `core/` and `features/` | the page's DOM, extension storage, messages |
| The page's own world (MAIN) | `*.page.js` | the page's editor (CodeMirror) and MathJax |
| Offscreen document and its Workers | `runtimes/` | WebAssembly compilers and interpreters |
| Service worker | `background/` | opens the offscreen document, forwards requests to it |

Content scripts are plain scripts: each registers itself on the global namespace `BOJ`, and the load order is the order in `manifest.json`. Content scripts and `*.page.js` files talk through `boj-panel-*` events (`core/page-bridge.js` ↔ `core/editor.page.js`). `runtimes/` uses ES modules.

A request goes: feature → `chrome.runtime.sendMessage` → service worker → offscreen document (`runtimes/offscreen.js`) → the language's runtime → its Worker.

## Files

```
manifest.json
src/
  core/                      shared by the submit page's features
    dom.js                     DOM helpers, the BOJ namespace
    page-bridge.js             events exchanged with the page world
    editor.page.js             the page's editor: read, write, jump to a line, cursor, compiler marks
    language.js                the selected submit language → runtime
    toolbar.js                 the button row at the bottom right, shortcuts
    editor-frame.js            around the editor: Run and 제출, the card's header; places the parts below
    editor-status.js           the status line under the editor: saved, cursor, dragging the editor's height
    bottom-panel.js            the bottom panel under the card: its tabs (Testcase, Test Result)
    result-box.js              the Result tab
    toast.js                   notices
  features/
    problem/                 the problem panel on the submit page
      problem.js               problem number, loading the problem page and examples (stored copy first)
      problem-cache.js         stored problem pages (the last 100; lets the submit page skip asking BOJ)
      save-on-visit.js         problem page: stores the problem when it is opened
      panel.js                 the panel: its tabs, width, show / hide
      problem-view.js          its Problem tab: the problem's text   + language-switch.js (Korean / English)
      mathjax.page.js          typesets formulas with the page's MathJax
    submissions/             the problem panel's Submissions tab
      status-page.js           reading my submissions from BOJ's status page (채점 현황)
      runtime-errors.js        what a runtime error's kind means
      judged-percent.js        how far judging had got before a wrong verdict ("judgedPercent")
      submissions.js           the tab: the table, following a submission being judged
    notes/                   the problem panel's Notes tab, saved per problem
      notes.js                 the tab: the sketch above a text box
      sketch.html, sketch-frame.js  the sketch: Excalidraw in an extension page, in an iframe ("sketch:<problem id>")
      notes-store.js           the text's storage ("notes:<problem id>")
    font-size/               A− / A+ in the card's header: the editor's font size ("editorFontSize")
    timer/                   the timer on the right of the row with Run and 제출 ("timer:<problem id>")
    submit-form/             BOJ's own submit form
      layout.js                a shorter problem menu; beside the panel, no label column or fixed width
      code-open.js             소스 코드 공개 as a dropdown right of the language select
    check-run/               Run   (uses problem for the examples)
      code-job.js              running a job with the editor's code
      diagnostics.js           compiler output, marks in the editor
      example-run.js           Run, verdicts + run-report.js (showing results)
      custom-tests.js          your own examples      + custom-tests-editor.js (the Testcase tab, one case at a time)
    drafts/                  saved code per problem   (uses problem, templates)
      draft-store.js           storage                + draft-menu.js (list and preview)
      drafts.js                restore on open, autosave, run snapshots
    templates/               starting code per language
      templates.js             defaults and loading (also used by the settings)
      code-template.js         template button (icon above the editor)
    autocomplete/            (its ● Auto button sits above the editor)
      autocomplete.js          forwards completion requests, on/off button
      list.page.js             the completion list in the editor
    comment-toggle/
      comment-toggle.page.js   ⌘/ in the editor
    shortcuts/
      shortcuts-help.js        keyboard button: the window listing every shortcut
    workbook/                Workbooks window (every page): workbook and practice names per group, shortcuts
      store.js, groups.js      storage, the list of groups
      shortcuts.js             workbooks added by hand
      sources.js               reads a group's workbook or practice list page
      widgets.js, panel.js     the window
    dark-mode/
      dark-mode.js             dark mode (every page)
  runtimes/                  the offscreen document: compiling, running, completing
    offscreen.html, offscreen.js   request routing: msg.runtime → { check, run, complete, isWarm }
    run-once.js                one run per Worker, time limit, spare Workers (shared by the languages)
    clang/                   C / C++
      index.js                 the runtime: the shared clang Worker, compile and run
      clang-worker.js          clang (check, compile, complete)
      run-worker.js            runs one compiled program
      stack-trace.js           runtime error stack → source lines   + dwarf-lines.js (DWARF line tables)
    python/                  Python
      index.js                 the runtime: check, run, the completion Worker
      run-worker.js            Pyodide: checks or runs one program
      complete-worker.js       Pyodide kept loaded for completion   + complete.py (the analysis)
    java/                    Java
      index.js                 the runtime: compile, then run
      compile-worker.js        javac + TeaVM          + rewrite.js (rewrites the source for this runtime)
      run-worker.js            runs one compiled program
      complete.js              completion (types followed from class data and the source)
      shims/                   replacement classes: I/O, Scanner, formatting
  background/                service worker: forwards requests to the offscreen document
  options/                   settings popup (dark mode, templates)
test/
  run.mjs                    end-to-end tests: picks them by name, runs, counts
  harness/                   headless Chromium, fake BOJ pages, submit-page helpers
  suites/                    the tests, one file per area (examples, warm, editor, frame, …)
  cases/<name>/              examples (N.in, N.out) and solutions per kind of problem
  completions.mjs            completion cases (what must be offered where)
  editor.mjs                 typing into the editor: completion list, toggle
  third_party/codemirror/         CodeMirror 5 for the test page
licenses/                    third-party license texts (listed in THIRD_PARTY_NOTICES.md)
icons/                       icons (icon.svg → scripts/render-icons.mjs → PNG)
scripts/package.sh           builds the zip for the store
scripts/build-excalidraw.sh  builds third_party/excalidraw/ from npm (Excalidraw + React)
clang/, third_party/              third-party software
```

## Adding things

- **A feature**: a new folder in `src/features/`, with its files added to `manifest.json` after the `core` files it uses.
- **A language**: a new folder in `src/runtimes/` whose `index.js` exports `{ check, run, complete, isWarm }`, one line in `runtimes/offscreen.js`, and its submit-form names in `core/language.js`.

Where the software in `third_party/` comes from, and their licenses, is in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Formatting

The code is formatted with [Prettier](https://prettier.io) (`.prettierrc.json`; vendored code, test inputs and Markdown are left out in `.prettierignore`). It is the only development dependency, and nothing of it goes into the extension.

```
npm install
npm run format         # format everything
npm run format:check   # check without changing
```

