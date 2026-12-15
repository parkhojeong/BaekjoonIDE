// Tests of the completion list in the editor, run by test/suites/editor.mjs. Each test types into the
// (real CodeMirror) editor of the fake submit page and checks what shows up.
//   run(t, check): t = the tools from suites/editor.mjs (code, type, key, list, lastLine, toggle, ...),
//   check(ok, message) records a failure.
const START = '#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n    vector<int> vec;\n    ';
const has = (list, ...names) => !!list && names.every((n) => list.names.includes(n));
const show = (list) => (list ? `list: ${list.names.slice(0, 12).join(' ')}` : 'the list did not open');

export default [
  {
    name: 'opens-after-dot',
    async run(t, check) {
      await t.code(START);
      await t.type('vec.');
      const list = await t.list(60000); // the first one prepares the headers
      check(has(list, 'push_back', 'size', 'empty'), `vector members must follow vec. ${show(list)}`);
    },
  },
  {
    name: 'narrows-while-typing',
    async run(t, check) {
      await t.code(START);
      await t.type('vec.pu');
      await t.sleep(300);
      const list = await t.list();
      check(list?.names.join() === 'push_back', `vec.pu must leave only push_back. ${show(list)}`);
    },
  },
  {
    name: 'enter-inserts',
    async run(t, check) {
      await t.code(START);
      await t.type('vec.pu');
      await t.sleep(300);
      await t.list();
      await t.key('Enter');
      check(
        (await t.lastLine()) === '    vec.push_back',
        `Enter must insert push_back: ${JSON.stringify(await t.lastLine())}`,
      );
      check((await t.list(300)) === null, 'the list must close after inserting');
    },
  },
  {
    name: 'arrows-and-tab',
    async run(t, check) {
      await t.code(START);
      await t.type('vec.');
      const list = await t.list();
      await t.key('ArrowDown');
      await t.key('ArrowDown');
      const moved = await t.list();
      check(moved?.selected === list?.names[2], `↓ twice must select the third item: ${moved?.selected}`);
      await t.key('ArrowUp');
      await t.key('Tab');
      check(
        (await t.lastLine()) === `    vec.${list?.names[1]}`,
        `Tab must insert the second item: ${JSON.stringify(await t.lastLine())}`,
      );
    },
  },
  {
    name: 'escape-closes',
    async run(t, check) {
      await t.code(START);
      await t.type('vec.');
      check((await t.list()) !== null, 'the list must open');
      await t.key('Escape');
      check((await t.list(300)) === null, 'Esc must close it');
      check((await t.lastLine()) === '    vec.', `Esc must not change the code: ${JSON.stringify(await t.lastLine())}`);
    },
  },
  {
    name: 'backspace-widens',
    async run(t, check) {
      await t.code(START);
      await t.type('vec.push');
      await t.sleep(300);
      const narrow = await t.list();
      for (let i = 0; i < 4; i++) await t.key('Backspace');
      await t.sleep(400);
      const wide = await t.list();
      check(
        narrow?.names.length === 1 && has(wide, 'size', 'push_back'),
        `deleting must widen the list again. ${show(wide)}`,
      );
    },
  },
  {
    name: 'names-after-two-letters',
    async run(t, check) {
      await t.code(`${START}int answer_count = 0;\n    `);
      await t.type('a');
      check((await t.list(700)) === null, 'one letter must not open it');
      await t.type('ns');
      const list = await t.list();
      check(list?.names[0] === 'answer_count', `ans must offer answer_count. ${show(list)}`);
    },
  },
  {
    name: 'ctrl-space-opens',
    async run(t, check) {
      await t.code(START);
      await t.type('v');
      check((await t.list(700)) === null, 'one letter must not open it');
      await t.key(' ', { ctrl: true });
      const list = await t.list();
      check(has(list, 'vec', 'vector'), `Ctrl+Space must offer names starting with v. ${show(list)}`);
    },
  },
  {
    name: 'shortcut-toggles',
    async run(t, check) {
      await t.code(START);
      await t.key('.', { mod: true });
      await t.sleep(400);
      check((await t.toggleLabel()) === 'off', `⌘. (Ctrl+.) must turn it off: ${await t.toggleLabel()}`);
      check(
        (await t.lastLine()) === '    ',
        `the shortcut must not type anything: ${JSON.stringify(await t.lastLine())}`,
      );
      await t.type('vec.');
      check((await t.list(1500)) === null, 'no list while it is off');
      await t.key('.', { mod: true });
      await t.sleep(400);
      check((await t.toggleLabel()) === 'on', `pressing again must turn it on: ${await t.toggleLabel()}`);
      await t.code(START);
      await t.type('vec.');
      check(has(await t.list(), 'push_back'), 'the list must come back once on');
    },
  },
  {
    name: 'closes-after-paren',
    async run(t, check) {
      await t.code(START);
      await t.type('sort');
      check(has(await t.list(), 'sort'), 'sort must be offered');
      await t.type('(');
      check((await t.list(400)) === null, 'typing ( must close it');
      check((await t.lastLine()) === '    sort(', `the typed text must stay: ${JSON.stringify(await t.lastLine())}`);
    },
  },
  {
    name: 'not-in-comment-string-number',
    async run(t, check) {
      await t.code(`${START}// vec.`);
      await t.type('si');
      check((await t.list(700)) === null, 'must not open inside a comment');
      await t.code(`${START}string s = "vec.`);
      await t.type('si');
      check((await t.list(700)) === null, 'must not open inside a string');
      await t.code(`${START}double d = 3`);
      await t.type('.');
      check((await t.list(700)) === null, "must not open after a number's point");
      await t.code('#include <bits/stdc++.h>\n#inc');
      await t.type('lu');
      check((await t.list(700)) === null, 'must not open on an #include line');
    },
  },
  {
    name: 'arrow-and-scope',
    async run(t, check) {
      await t.code(
        '#include <bits/stdc++.h>\nusing namespace std;\nstruct Node { int weight; Node* next; };\nint main() {\n    Node* p = nullptr;\n    if (p',
      );
      await t.type('->');
      const arrow = await t.list();
      check(arrow?.names.join() === 'next,weight', `fields must follow p->. ${show(arrow)}`);
      await t.code(`${START}string`);
      await t.type('::n');
      check(has(await t.list(), 'npos'), 'string::n must offer npos');
    },
  },
  {
    name: 'toggle-button',
    async run(t, check) {
      check((await t.toggleLabel()) === 'on', `must start on: ${await t.toggleLabel()}`);
      await t.toggle();
      check((await t.toggleLabel()) === 'off', `clicking must turn it off: ${await t.toggleLabel()}`);
      await t.code(START);
      await t.type('vec.');
      check((await t.list(1500)) === null, 'no list while it is off');
      await t.toggle();
      check((await t.toggleLabel()) === 'on', 'clicking again must turn it on');
      await t.code(START);
      await t.type('vec.');
      check(has(await t.list(), 'push_back'), 'the list must come back once on');
    },
  },
  {
    name: 'toggle-only-for-supported-languages',
    async run(t, check) {
      check(await t.toggleVisible(), 'the autocomplete button must show for C++');
      for (const [language, visible] of [
        ['Python 3', true],
        ['C11', true],
        ['Java 11', true],
        ['Kotlin (JVM)', false],
        ['C++17', true],
      ]) {
        await t.language(language);
        await t.sleep(800);
        check(
          (await t.toggleVisible()) === visible,
          `the autocomplete button must ${visible ? 'show' : 'be hidden'} for ${language}`,
        );
      }
    },
  },
  {
    name: 'c-language',
    async run(t, check) {
      await t.language('C11');
      await t.code('#include <stdio.h>\n#include <string.h>\nint main(void) {\n    ');
      await t.type('strl');
      check(has(await t.list(), 'strlen'), 'strl must offer strlen in C');
    },
  },
  {
    name: 'other-languages-stay-quiet',
    async run(t, check) {
      await t.language('Kotlin (JVM)');
      await t.code('fun main() {\n    ');
      await t.type('System.');
      check((await t.list(1500)) === null, 'no list for Kotlin');
    },
  },
  {
    name: 'python',
    async run(t, check) {
      await t.language('Python 3');
      await t.code('import sys\ninput = sys.stdin.readline\nwords = input().split()\n');
      await t.type('words.');
      check(has(await t.list(30000), 'append', 'sort'), 'list methods must follow words.'); // the first one loads Python
      await t.type('so');
      await t.sleep(200);
      await t.key('Enter');
      check((await t.lastLine()) === 'words.sort', `Enter must insert sort: ${JSON.stringify(await t.lastLine())}`);
      await t.type('()');
      await t.key('Enter');
      await t.type('# words.');
      check((await t.list(700)) === null, 'must not open in a comment');
      await t.key('Enter');
      await t.type('pri');
      check(has(await t.list(), 'print'), 'pri must offer print');
    },
  },
  {
    name: 'java',
    async run(t, check) {
      await t.language('Java 11');
      await t.code(
        'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        List<Integer> numbers = new ArrayList<>();\n        ',
      );
      await t.type('numbers.');
      check(has(await t.list(), 'add', 'size', 'get'), 'List members must follow numbers.');
      await t.type('ad');
      await t.sleep(200);
      await t.key('Enter');
      check(
        (await t.lastLine()) === '        numbers.add',
        `Enter must insert add: ${JSON.stringify(await t.lastLine())}`,
      );
      await t.type('(1);');
      await t.key('Enter');
      await t.type('numbers.forEach(x -');
      await t.type('>');
      check((await t.list(700)) === null, "must not open after a lambda's ->");
      await t.type(' System.out.pr');
      check(has(await t.list(), 'println', 'printf'), 'System.out.pr must offer println');
    },
  },
];
