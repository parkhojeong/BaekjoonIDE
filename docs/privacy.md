# Privacy Policy (BaekjoonIDE)

Last updated: 2026-12-14

BaekjoonIDE is a Chrome extension that works only on Baekjoon Online Judge (acmicpc.net). **It does not send any user data to any server, including the developer's.**

## Data it stores

Everything is kept inside your browser, in the extension's storage.

| Data | Used for | Where |
| --- | --- | --- |
| Code you are writing (drafts) and a summary of example-run results | saving and restoring code per problem | this device (`chrome.storage.local`) |
| Your own examples | running examples | this device |
| Your notes on a problem (sketch and text) | the Notes tab | this device |
| A problem's timer (its length and end) | the timer | this device |
| How far judging got for your recent submissions (submission number and percent, the last 100) | the Submissions tab | this device |
| The text of recently viewed problems (up to 100) | showing the problem on the submit page | this device |
| Group names and numbers, the names of group workbooks and practices, workbook shortcuts | the Workbooks window | this device |
| Settings (dark mode, autocomplete on/off, code templates) | keeping your settings | Chrome's sync storage (`chrome.storage.sync`) |

If Chrome sync is on, Chrome syncs the settings through your Google account. That is a feature of Chrome; the developer has no access to it.

## Network requests

- The only requests the extension makes are to acmicpc.net itself, the site you are looking at (a problem's page, your submissions to it on the status page, a group's workbook or practice list page). They are made with your existing session. To ask for your own submissions, the extension reads your BOJ username from the page's top bar and puts it in that request; it does not store it, and it does not read or store your password or cookies.
- Running examples and autocomplete are done inside the browser by the compilers and interpreters bundled with the extension (WebAssembly). Your code never leaves the device.
- No analytics, ads or tracking. No code is downloaded from outside and run.

## Deleting data

Removing the extension removes everything it stored. Drafts, your own examples, groups and shortcuts can also be removed one by one inside the extension.

## Contact

https://github.com/parkhojeong/boj-extension/issues
