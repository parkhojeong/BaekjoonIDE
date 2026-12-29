# Tests

```
node test/run.mjs            # everything
node test/run.mjs bfs        # only tests with "bfs" in the name
node test/run.mjs Main.java  # only the Java solutions
node test/run.mjs completion # only the completion candidates
node test/run.mjs editor     # only the completion list in the editor
node test/run.mjs warm       # a rerun must not load the runtime again
node test/run.mjs workbook   # the Workbooks window
node test/run.mjs frame      # around the editor: Run, the card, the bottom panel, the divider
node test/run.mjs submissions # the Submissions tab of the problem panel
node test/run.mjs notes      # the Notes tab: sketch, text, saved per problem
node test/run.mjs timer      # the problem timer
node test/run.mjs code-open  # the 소스 코드 공개 dropdown, the form beside the panel
node test/run.mjs editor-height  # dragging the status line resizes the editor
node test/run.mjs font-size  # A− / A+: the editor's font size
node test/run.mjs indent     # Tab / Shift-Tab on a selection
node test/run.mjs cleanup    # closing every window lets go of the runtimes
```

Needs Node 22 or later and Chromium (`npx playwright install chromium`, or set `CHROME_PATH`).

The solutions in `test/cases/` (I/O, sorting, BFS / DFS, Dijkstra, DP, union-find, binary search, strings, stacks, big numbers, floating-point output, backtracking, ...) are run through **Run** of the extension loaded in headless Chromium, and the verdicts are checked. BOJ's pages are replaced by fakes, so nothing connects to acmicpc.net.

To test a built package instead of the source folder, unpack the zip and point `EXTENSION_DIR` at it:

```
EXTENSION_DIR=<folder the zip was unpacked to> node test/run.mjs
```

`SHOT_DIR=<folder>` saves screenshots taken along the way (frame, submissions, notes, timer, code-open) to look at the layout.

## Layout

- `test/run.mjs`: picks the tests by name, runs them in order and counts what passed.
- `test/harness/`: the browser (`browser.mjs`), the fake BOJ pages (`fake-boj.mjs`), working with the submit page (`page.mjs`: opening it, running code), paths and cases (`common.mjs`).
- `test/suites/`: the tests, one file per area. Each exports `() => [{ name, run(ctx) }]`; `run` throws to fail, and its message is shown.

## Adding a test

Add it to the matching file in `test/suites/`, or make a new file there and add it to `SUITES` in `test/run.mjs` (the order there is the order they run in; `cleanup` stays last). A new fake BOJ page goes in `test/harness/fake-boj.mjs`.

## Adding a case

Put the examples (`1.in`, `1.out`, …) and solutions (any of `Main.java`, `main.py`, `main.cpp`, `main.c`) in `test/cases/<name>/`. For a case that must fail, write a regular expression the result has to match in `expect.txt`.

Completion cases are in `test/completions.mjs` (what must be offered where) and `test/editor.mjs` (typing into the editor and checking the list, keys and toggle). The editor on the test page is CodeMirror 5 (MIT) from `test/third_party/codemirror/`.
