// completion/<name>: what code completion offers, asked the way the editor does
// (features/autocomplete/list.page.js). The cases are in test/completions.mjs.
import COMPLETIONS from '../completions.mjs';

export default () =>
  COMPLETIONS.map((c, i) => ({
    name: `completion/${c.name}`,
    async run({ openSubmit, setLanguage, evaluate }) {
      await openSubmit(999, { reuse: true });
      const at = c.code.indexOf('|');
      const before = c.code.slice(0, at);
      const word = /[A-Za-z0-9_]*$/.exec(before)[0];
      const lineStart = before.lastIndexOf('\n') + 1;
      const detail = {
        id: i + 1,
        code: c.code.replace('|', ''),
        prefix: word,
        line: before.split('\n').length,
        col: before.length - word.length - lineStart + 1,
        member: /(?:\.|->|::)\s*$/.test(before.slice(0, before.length - word.length)),
      };
      await setLanguage(c.language);
      const names = await evaluate(`new Promise((resolve) => {
      const onResult = (e) => {
        if (e.detail.id !== ${detail.id}) return;
        document.removeEventListener('boj-panel-complete-result', onResult);
        resolve(e.detail.items && e.detail.items.map((item) => item.name));
      };
      document.addEventListener('boj-panel-complete-result', onResult);
      document.dispatchEvent(new CustomEvent('boj-panel-complete-request', { detail: ${JSON.stringify(detail)} }));
      setTimeout(() => resolve('(no answer within 1 minute)'), 60000);
    })`);
      const problems = [];
      if (c.expect === null) {
        if (names !== null) problems.push(`expected no completion, got: ${JSON.stringify(names).slice(0, 200)}`);
      } else if (!Array.isArray(names)) {
        problems.push(`no completion list: ${names}`);
      } else {
        for (const name of c.expect) if (!names.includes(name)) problems.push(`missing: ${name}`);
        for (const name of c.absent ?? []) if (names.includes(name)) problems.push(`must not appear: ${name}`);
        if (c.first && names[0] !== c.first) problems.push(`the first item is ${names[0]}, not ${c.first}`);
        if (problems.length) problems.push(`list: ${names.slice(0, 30).join(' ')}`);
      }
      if (problems.length) throw new Error(problems.join('\n'));
    },
  }));
