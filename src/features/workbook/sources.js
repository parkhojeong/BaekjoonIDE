// Reads the names of a group's workbooks or practices off its BOJ list page (fetched and
// parsed). A stored copy is shown while it is fresh enough (see KINDS): BOJ is asked only for
// lists not stored yet or too old, or on ↻ (force). Each entry keeps `at`, when it was fetched.
BOJ.workbook.sources = (() => {
  const { get, set, fetchDoc } = BOJ.workbook;
  // An empty list stored by an older version is asked for again too.
  const cached = (entry, force, fetch) => (!force && entry?.items?.length ? entry : fetch());

  // A group's list page, read for the links to its items. kind:
  //   workbook: /group/workbook/<gid>, links to /group/workbook/view/<gid>/<id>; kept however old
  //   practice: /group/practice/<gid>, links to /group/practice/view/<gid>/<id>; a new one comes
  //             every so often, so a copy older than an hour is read again
  const KINDS = {
    workbook: {
      page: (gid) => `/group/workbook/${gid}`,
      link: '/workbook/view/',
      cache: 'groupCache',
      maxAge: Infinity,
    },
    practice: {
      page: (gid) => `/group/practice/${gid}`,
      link: '/practice/view/',
      cache: 'practiceCache',
      maxAge: 60 * 60 * 1000,
    },
  };

  // -> { at, items: [{ href, title }], groupName, page } (page: what BOJ sent, to tell why a list
  //    came out empty).
  async function groupList(kind, gid, force = false) {
    const { page: pageOf, link, cache: key, maxAge } = KINDS[kind];
    const entry = (await get(key, {}))[gid];
    // Older versions stored workbooks as `workbooks`.
    const items = entry?.items ?? entry?.workbooks;
    const fresh = items?.length && Date.now() - entry.at < maxAge;
    return cached(fresh ? { ...entry, items } : null, force, async () => {
      const { res, doc } = await fetchDoc(pageOf(gid));
      if (/\/login/.test(res.url) || doc.querySelector('form[action*="login"] input[name="login_user_id"]')) {
        throw new Error('you need to log in');
      }
      // Any such link in the page body (layout-agnostic: the exact group page markup may vary).
      const seen = new Set();
      const items = [];
      for (const a of doc.querySelectorAll(`.container a[href*="${link}"], table a[href*="${link}"]`)) {
        const href = a.getAttribute('href');
        const title = a.textContent.trim();
        if (!title || seen.has(href)) continue;
        seen.add(href);
        items.push({ href, title });
      }
      const groupName = doc.querySelector('.page-header h1, .page-header h3')?.textContent.trim();
      const page = `${new URL(res.url).pathname} · "${doc.title.trim()}" · ${doc.querySelectorAll('a').length} links`;
      const entry = { at: Date.now(), items, groupName, page };
      // An empty list is not kept: the next opening asks BOJ again.
      if (items.length) await set(key, { ...(await get(key, {})), [gid]: entry });
      return entry;
    });
  }

  return { groupList };
})();
