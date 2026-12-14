# Structure

The extension is loaded as it is, without a build step. Each content-script module is one file and registers itself on the global namespace `BOJ`. The load order is the order in `manifest.json`.

```
manifest.json
src/
  shared/templates.js        code template defaults and loading (used by the submit page and the settings)
  background/                service worker: forwards requests to the offscreen document
  offscreen/                 compiling and running (the offscreen document and its Workers)
    offscreen.js               request routing
    compiler.js                the clang Worker         → clang-worker.js
    runner.js                  one run per example, time limit, spare Workers
                                 → run-worker.js (C / C++), python-worker.js (Python),
                                   java-compile-worker.js · java-run-worker.js (Java)
    java-complete.js           Java autocomplete (types followed from class data and the source)
    python-completer.js        the Python autocomplete Worker  → python-complete-worker.js, python/complete.py (analysis)
    java-rewrite.js            rewrites Java source for this runtime  + java/ (replacement classes: I/O, Scanner, formatting)
    dwarf-lines.js             reads DWARF line tables
    stack-trace.js             runtime error stack → source lines
  options/                   settings popup (dark mode, autocomplete, templates)
  content/
    dark-mode.js             dark mode
    common/dom.js            DOM helpers, the BOJ namespace
    common/problem-cache.js  stored problem pages (the last 100; lets the submit page skip asking BOJ)
    problem/save.js          problem page: stores the problem when it is opened
    submit/                  submit page
      problem.js               problem number, loading the problem page and examples (stored copy first)
      page-bridge.js           events exchanged with the page world (src/page)
      language.js              the selected submit language
      problem-panel.js         problem panel             + problem-language.js (language switch)
      toolbar.js               the button row at the bottom right, shortcuts
      result-box.js            result box                + diagnostics.js (compiler output)
      code-job.js              shared flow of the buttons that use a compiler
      syntax-check.js          Check syntax
      example-run.js           Run examples, verdicts    + run-report.js (showing results)
      custom-tests.js          your own examples         + custom-tests-editor.js (the editing window)
      draft-store.js           draft storage             + draft-menu.js (list and preview)
      code-template.js         Template button
      drafts.js                restore on open, autosave, run snapshots
      toast.js                 notices
      autocomplete.js          forwards completion requests (C / C++ / Java / Python), on/off button
    workbook/                Workbooks window (every page): workbook names per group, shortcuts
      store.js, groups.js      storage, the list of groups
      shortcuts.js             workbooks added by hand
      sources.js               reads a group's workbook list page
      widgets.js, panel.js     the window
  page/                      scripts that run in the page world (MAIN)
    mathjax.js, editor.js, comment-toggle.js
    autocomplete.js            the completion list (opening it in the editor, choosing)
test/
  run.mjs                    end-to-end tests (headless Chromium + fake BOJ pages)
  cases/<name>/              examples (N.in, N.out) and solutions per kind of problem
  completions.mjs            completion cases (what must be offered where)
  editor.mjs                 typing into the editor: completion list, toggle
  vendor/codemirror/         CodeMirror 5 for the test page
licenses/                    third-party license texts (listed in THIRD_PARTY_NOTICES.md)
icons/                       icons (icon.svg → scripts/render-icons.mjs → PNG)
scripts/package.sh           builds the zip for the store
clang/, vendor/              third-party software
```

Where `clang/` and `vendor/` come from, and their licenses, is in the [README](../README.md#third-party-software).
