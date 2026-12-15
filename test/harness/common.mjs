// What the test files share: where things are, the languages of the fake submit page, and the
// cases under test/cases/.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
export const CASES = join(ROOT, 'test', 'cases');
// The case the warm/ and cleanup/ tests run (served as problem 998).
export const WARM_DIR = join(CASES, 'sort-multikey');
// Solution file -> the language chosen for it in the submit page's list (in this order).
export const LANGUAGES = {
  'main.c': 'C11',
  'main.cpp': 'C++17',
  'main.py': 'Python 3',
  'Main.java': 'Java 11',
  'Main.kt': 'Kotlin (JVM)',
  'pypy.py': 'PyPy3',
};
export const languageIndex = (name) => Object.values(LANGUAGES).indexOf(name);

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const read = (...path) => readFileSync(join(...path), 'utf8');

// A case is a folder:
//   1.in, 1.out, 2.in, ...                  the problem's examples
//   Main.java, main.py, main.cpp, main.c    solutions; each must get every example right
//   expect.txt                              optional: instead, the result must match this regular expression
// Served as problem 1000 + its place in this list.
export function readCases() {
  return readdirSync(CASES, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const dir = join(CASES, d.name);
      const files = readdirSync(dir);
      return {
        name: d.name,
        examples: files
          .filter((f) => /^\d+\.in$/.test(f))
          .sort((a, b) => parseInt(a) - parseInt(b))
          .map((f) => ({ input: read(dir, f), output: read(dir, f.replace('.in', '.out')) })),
        expect: files.includes('expect.txt') ? new RegExp(read(dir, 'expect.txt').trim()) : null,
        solutions: files.filter((f) => LANGUAGES[f]).map((f) => ({ file: f, code: read(dir, f) })),
      };
    });
}
