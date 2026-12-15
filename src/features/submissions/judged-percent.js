// How far judging had got before a wrong verdict ("73%"), as seen while the submission was
// being followed in the Submissions tab. Kept in chrome.storage.local "judgedPercent"
// (submission id -> percent, the last 100).
BOJ.judgedPercent = (() => {
  // The highest percent seen while each submission was judged; a finished one that is not
  // accepted gets it as lastPercent.
  const PERCENT_KEY = 'judgedPercent';
  async function remember(rows) {
    const seen = (await chrome.storage.local.get(PERCENT_KEY))[PERCENT_KEY] ?? {};
    let changed = false;
    for (const r of rows) {
      if (r.pending && r.percent >= 0 && r.percent > (seen[r.id] ?? -1)) {
        seen[r.id] = r.percent;
        changed = true;
      }
      if (!r.pending && !r.accepted && seen[r.id] !== undefined) r.lastPercent = seen[r.id];
    }
    if (changed) {
      const ids = Object.keys(seen)
        .sort((a, b) => b - a)
        .slice(0, 100);
      chrome.storage.local.set({ [PERCENT_KEY]: Object.fromEntries(ids.map((k) => [k, seen[k]])) });
    }
  }

  return { remember };
})();
