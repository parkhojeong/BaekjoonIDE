// 📚 Workbooks window (every BOJ page): per group, the names of that group's workbooks and
// practices, each a link to its page. Only the group's list pages are read, never the
// workbooks or practices themselves.
// This file: its chrome.storage.local access, and fetching the BOJ pages it reads. Keys
// used by the workbook modules:
//   "groups"     = { [gid]: { gid, name, addedAt } }                          (groups.js)
//   "groupCache" = { [gid]: { at, items: [{ href, title }], groupName } }     (sources.js)
//   "practiceCache" = the same, for the groups' practices                     (sources.js)
//   "shortcuts"  = { [href]: { href, title, addedAt } }                     (shortcuts.js)
//   "collapsed"  = { [section key]: true | false }                            (widgets.js)
BOJ.workbook = (() => {
  // Opening the window can need several pages at once (one per group). BOJ answers
  // bursts with empty pages, so they go one at a time, at least GAP_MS apart, and a page
  // already on its way is shared instead of asked for again.
  const GAP_MS = 500;
  let queue = Promise.resolve();
  const inFlight = new Map();

  // Resolves to { res, doc }; rejects when BOJ sends an empty page.
  function fetchDoc(url) {
    if (inFlight.has(url)) return inFlight.get(url);
    const job = queue.then(async () => {
      const res = await fetch(url, { credentials: 'include' });
      const text = await res.text();
      if (!text.trim()) throw new Error('BOJ sent an empty page. Try again in a moment');
      return { res, doc: new DOMParser().parseFromString(text, 'text/html') };
    });
    queue = job.catch(() => {}).then(() => new Promise((resolve) => setTimeout(resolve, GAP_MS)));
    inFlight.set(url, job);
    const done = () => inFlight.delete(url);
    job.then(done, done);
    return job;
  }

  return {
    get: async (key, fallback) => (await chrome.storage.local.get(key))[key] ?? fallback,
    set: (key, value) => chrome.storage.local.set({ [key]: value }),
    fetchDoc,
  };
})();
