// examples: every solution under test/cases/ through the Run button, as a user would.
// <case>/<file>: Accepted on every example, or the result matches the case's expect.txt.
export default ({ cases }) =>
  cases.flatMap((c, i) =>
    c.solutions.map((solution) => ({
      name: `${c.name}/${solution.file}`,
      async run({ openSubmit, run }) {
        await openSubmit(1000 + i, { reuse: true, settle: 0 });
        let result;
        try {
          result = await run(solution);
        } catch (e) {
          result = `(test error) ${e.message}`;
        }
        const n = c.examples.length;
        const ok = c.expect
          ? c.expect.test(result)
          : /^Accepted\b/.test(result) && (result.match(/✓/g) ?? []).length === n;
        if (!ok) {
          const lines = result
            .split('\n')
            .filter((l) => l.trim())
            .slice(0, 40);
          throw new Error([...(c.expect ? [`expected: /${c.expect.source}/`] : []), ...lines].join('\n'));
        }
      },
    })),
  );
