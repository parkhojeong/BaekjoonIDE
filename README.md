# bojx

A Chrome extension for the submit page of Baekjoon Online Judge (acmicpc.net): write code next to the problem, run the examples and see the errors before you submit.

![The submit page with the problem panel and an example-run result](docs/store/1-example-run.png)

## Install

1. Download this repository (`git clone` or the ZIP).
2. Open `chrome://extensions` in Chrome and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this folder.

## Supported languages

C, C++, Python 3 (and PyPy3), Java

- For C / C++ the language standard follows the language picked in the submit form (`C++17` → `gnu++17`, `C11` → `gnu11`).
- Python 3 and PyPy3 both run on the same CPython.
- Java runs on the same compiler whichever version is picked in the submit form (Java 8 / 11 / 15, ...).

## Features

### Reading the problem

- **Problem panel**: shows the problem on the left of the submit page. Switch between Korean and English; the last language you chose is remembered (📌).

### Checking and running

- A runtime (compiler or interpreter) is loaded once, the first time its language is used, and then stays in memory until every browser window is closed.
- **Check syntax** (`⌘;`): checks the code inside the browser (clang for C / C++, CPython for Python, javac for Java). Click an error line to jump to it.
- **Run examples** (`⌘'`): runs the code on the example inputs and compares the output with the example outputs. Shows input and output, debug output (stderr), time limit exceeded (5 s) and runtime errors. For a runtime error or a timeout it shows, like an IDE, a console in output order, the original error, a stack trace (`at function (main.cpp:line)`, click to jump there) and the exit code (SIGSEGV, ...).
- **+ Example**: your own examples, saved per problem and run together with the problem's. Leave the expected output empty to just see the output.

### Writing code

- **Drafts**: the code you are writing is saved automatically per problem, and every example run leaves a snapshot with its result. Preview a draft in the list, then load it.
- **Template**: an empty editor starts from the template of the selected language (C / C++ / Java / Python), and the button applies it at any time. Edit the templates in the extension's settings.
- **Autocomplete** (C / C++ / Java / Python): a list of candidates opens after two letters of a name, or after `.` `->` `::`. It follows the types of your variables: `vector` members after `v.`, a struct's fields after a struct variable, the element type's methods after Java's `list.get(0).`, `str` methods after Python's `input().split()[0].`. Choose with `↑` `↓`, insert with `Enter` / `Tab`, close with `Esc`; `Ctrl+Space` opens the list yourself. Turn it on and off with the **Autocomplete on/off** button in the button row (`⌘.`, shown only for supported languages) or in the settings.
- **Toggle comment** (`⌘/`): comments or uncomments the selected lines.

### On every page

- **📚 Workbooks window**: at the bottom right of every BOJ page, the names of each group's workbooks, foldable per group. Click a name to open that workbook. A group is added when you visit one of its pages. Apart from the groups, open the window on a workbook page (`/workbook/view/…`) and click **＋ Add this workbook** to keep it under **⭐ Shortcuts**.
- **Dark mode**: turn on dark mode for the whole site from the extension's icon menu.

On Windows / Linux use `Ctrl` instead of `⌘`.

## Limitations

Checking and running happen in WebAssembly runtimes inside the browser (clang for C / C++, Pyodide for Python, TeaVM for Java), not on BOJ's servers. Code that passes here can still fail on BOJ, and the other way round.

### C / C++

- The target is 32-bit (wasm32): `long` and pointers are 4 bytes (8 on BOJ). Use `long long` for large numbers.
- Recursion is limited to about 10,000 levels by the browser. Deep recursion that passes on BOJ can stop here.
- Run times differ from BOJ's, and the memory limit is not checked. The time limit is 5 seconds whatever the problem says.
- Autocomplete takes a few seconds to get ready the first time (it starts when you first click the editor).

### C++ only

- The standard library is libc++, not GCC's libstdc++. GCC-only headers such as `<ext/pb_ds/...>` are missing (`<bits/stdc++.h>` is provided as a stand-in).
- Exceptions (`try` / `throw`) do not work when running examples. Checking syntax is not affected.

### Python

- Runs on Pyodide's CPython 3.14. PyPy3 also runs on CPython, so run times can differ a lot from BOJ's.
- Only the standard library is available.
- The memory limit is not checked. The time limit is 5 seconds whatever the problem says.
- Autocomplete does not run your code: it reads the source and infers types. It follows assignments, loops, function results and container elements, but offers nothing for values it cannot know, such as a function parameter without a type annotation. Only standard-library modules are supported, and the first use waits a second or two for Python to load.

### Java

- Runs on [TeaVM](https://teavm.org), compiled to WebAssembly, not on a JVM. Only part of Java's standard library exists, so code that works on BOJ fails to compile here when it uses something missing (threads, some methods such as `Integer.sum` or `Long.max`).
- I/O (`System.in`, `Scanner`, `BufferedReader`, `BufferedWriter`, `PrintWriter`), `printf` / `String.format` and `System.exit` are the extension's own replacements. They cover common use but are not identical to the JVM's (`Scanner`: the main methods only; formats: `%d %s %c %b %f %e %x %o %n`).
- An out-of-range array index, a division by zero or a null reference ends the program with a runtime error instead of a Java exception, so `try` / `catch` cannot catch it. Runtime errors have no stack trace (no line numbers). A wrong cast passes without a `ClassCastException`.
- Recursion is limited to about 2,000 to 6,000 levels depending on the function (shallower than C / C++). Deep recursion (DFS on a large tree or graph) that passes on BOJ can stop here.
- The class must be named `Main`, as on BOJ.
- Autocomplete is the extension's own reading of the source, not the compiler's. It follows variables, fields, method calls, arrays and generics, but where a type has to be inferred, such as a lambda's parameter or `stream().map(...)`, it offers nothing or only `Object`'s methods. Only methods that exist in this runtime are offered.
- Run times differ from BOJ's, and the memory limit is not checked. The time limit is 5 seconds whatever the problem says.

## Third-party software

- `clang/`: [YoWASP Clang](https://github.com/YoWASP/clang) (`@yowasp/clang` 21.1.4-3): LLVM / Clang, Apache License 2.0 with LLVM Exceptions. `clang/include/bits/stdc++.h` is a stand-in header added by this extension.
- `vendor/wasi-shim.js`: a bundle of [@bjorn3/browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim) 0.4.2, MIT OR Apache-2.0.
- `vendor/pyodide/`: [Pyodide](https://github.com/pyodide/pyodide) 314.0.8 (part of the core distribution), MPL-2.0. Includes CPython and its standard library.
- `vendor/teavm/`: [TeaVM](https://github.com/konsoletyper/teavm) and [teavm-javac](https://github.com/konsoletyper/teavm-javac) (the teavm.org playground build, 2025-06). TeaVM is under Apache License 2.0; the bundled javac (OpenJDK) is under GPLv2 with Classpath Exception. `teavm-runtime.js` is modified to run in an extension page (`new Function` removed), and `compile-classlib-teavm.bin` is modified with `patch-sdk.py`, which corrects method names (`getMessage`, `getClass`, `StringBuilder.append`, ...).

The full table is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the license texts are in `licenses/`; both go into the package.

## License

The extension's own code is under the [Apache License 2.0](LICENSE) (copyright notice in [NOTICE](NOTICE)). The bundled third-party software in `clang/` and `vendor/` (and CodeMirror in `test/vendor/`) stays under its own licenses, listed above.

## Development

The code layout is described in [docs/structure.md](docs/structure.md).

### Store package

```
sh scripts/package.sh        # dist/bojx-<version>.zip (without tests and docs)
```

The listing text and permission justifications are in [docs/store-listing.md](docs/store-listing.md), the privacy policy in [docs/privacy.md](docs/privacy.md).

### Tests

```
node test/run.mjs            # everything
node test/run.mjs bfs        # only tests with "bfs" in the name
node test/run.mjs Main.java  # only the Java solutions
node test/run.mjs completion # only the completion candidates
node test/run.mjs editor     # only the completion list in the editor
node test/run.mjs warm       # a rerun must not load the runtime again
node test/run.mjs workbook   # the Workbooks window
node test/run.mjs cleanup    # closing every window lets go of the runtimes
```

The solutions in `test/cases/` (I/O, sorting, BFS / DFS, Dijkstra, DP, union-find, binary search, strings, stacks, big numbers, floating-point output, backtracking, ...) are run through **Run examples** of the extension loaded in headless Chromium, and the verdicts are checked. BOJ's pages are replaced by fakes, so nothing connects to acmicpc.net. Needs Node 22 or later and Chromium (`npx playwright install chromium`, or set `CHROME_PATH`).

Adding a case: put the examples (`1.in`, `1.out`, …) and solutions (any of `Main.java`, `main.py`, `main.cpp`, `main.c`) in `test/cases/<name>/`. For a case that must fail, write a regular expression the result has to match in `expect.txt`. Completion cases are in `test/completions.mjs` (what must be offered where) and `test/editor.mjs` (typing into the editor and checking the list, keys and toggle). The editor on the test page is CodeMirror 5 (MIT) from `test/vendor/codemirror/`.
