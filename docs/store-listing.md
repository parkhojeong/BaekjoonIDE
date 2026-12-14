# Chrome Web Store listing

What to enter in the developer dashboard (https://chrome.google.com/webstore/devconsole).

## Package

```
sh scripts/package.sh        # dist/bojx-<version>.zip
EXTENSION_DIR=<folder the zip was unpacked to> node test/run.mjs   # test the package as it is
```

Every new upload needs a higher `version` in `manifest.json`.

## Store listing

- **Name**: bojx - Baekjoon Submit Helper (`name` in the manifest)
- **Summary** (at most 132 characters, `description` in the manifest): Baekjoon (acmicpc.net) submit page: problem panel, run examples and check syntax for C/C++/Python/Java, drafts, autocomplete.
- **Category**: Developer Tools
- **Language**: English

**Description**

```
On the submit page of Baekjoon Online Judge (acmicpc.net), write code next to the problem, then check it and run it inside the browser before you submit.

■ Reading the problem
· The problem is shown on the left of the submit page (Korean / English).

■ Checking and running (C, C++, Python 3 / PyPy3, Java)
· Check syntax: click an error line to jump to it.
· Run examples: runs the problem's examples and compares the output; shows time limit exceeded, runtime errors and the line they happened on.
· Your own examples, saved per problem, run together with the problem's.
· The compilers and interpreters are part of the extension, so your code never leaves your device.

■ Writing code
· Drafts: saved automatically per problem, with a snapshot on every example run.
· Templates: starting code per language (edit them in the settings).
· Autocomplete: follows the types of your variables to suggest members and methods.
· Toggle comment.

■ On every page
· Workbooks window: each group's workbooks, and shortcuts to workbooks you add yourself.
· Dark mode.

■ Good to know
· Checking and running happen in a WebAssembly runtime inside the browser, not on BOJ's judge. Run times and some behavior can differ from the real judging.
· This is not an official extension of Baekjoon Online Judge.
· Source: https://github.com/parkhojeong/boj-extension
```

## Graphics

- **Icon** 128×128: `icons/icon-128.png` (source `icons/icon.svg`, rendered again with `node scripts/render-icons.mjs`)
- **Screenshot**: `docs/store/1-example-run.png` (1280×800, the submit page with the problem panel and an example-run result). Between one and five can be uploaded; one is enough.
- Small promo tile 440×280 (optional)

## Privacy tab

- **Single purpose**: helps with solving problems on Baekjoon Online Judge (acmicpc.net): reading the problem on the submit page, checking and running code and help with writing it, shortcuts to workbooks, dark mode.
- **Permission justifications**
  - `storage`: stores drafts of your code, your own examples, recently viewed problems, the workbook lists and the settings (dark mode, autocomplete, templates) in the browser.
  - `offscreen`: runs the C / C++, Python and Java compilers and the user's programs in Web Workers. A service worker cannot create Workers, so an offscreen document is needed.
  - Host access (content scripts on `acmicpc.net`): adds the problem panel and buttons to the submit page, and shows dark mode and the Workbooks window on the site. It does nothing on other sites.
- **Remote code**: none. Every script and WebAssembly module is in the package (`wasm-unsafe-eval` in the CSP is for running the bundled WebAssembly).
- **Data usage**: no user data is collected (leave every box unchecked). Agree to the three statements (not sold, not used for unrelated purposes, not used for creditworthiness).
- **Privacy policy URL**: https://github.com/parkhojeong/boj-extension/blob/main/docs/privacy.md

## What a review may ask about

- The package is large (about 36 MB, about 120 MB unpacked, mostly clang). That is within the limit (2 GB), but the review may take longer.
- `third_party/pyodide/pyodide.mjs` still contains the address of Pyodide's default CDN as a string. The extension always tells Pyodide to use the files in the package, so no request goes to that address. That is the answer if asked.
- The name contains "Baekjoon". The description says the extension is not official.

## Steps

1. Register a developer account (a one-time fee; two-step verification is required).
2. New item → upload `dist/bojx-<version>.zip`.
3. Fill in the store listing and the privacy tab from this page, and upload the screenshot.
4. Choose the visibility (public / unlisted) and submit for review.
