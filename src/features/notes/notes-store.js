// My notes on this problem: the text, saved in chrome.storage.local "notes:<problem id>" as
// { text, at }. (The sketch saves itself, in "sketch:<problem id>": sketch-frame.js.)
// Shown in the Notes tab of the problem panel (notes.js).
BOJ.notesStore = (() => {
  const key = `notes:${BOJ.problem.id}`;
  return {
    load: async () => ({ text: '', at: 0, ...(await chrome.storage.local.get(key))[key] }),
    save: (notes) => chrome.storage.local.set({ [key]: notes }),
  };
})();
