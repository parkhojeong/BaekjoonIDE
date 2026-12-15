// The sketch pad of the Notes tab: Excalidraw (third_party/excalidraw, built by
// scripts/build-excalidraw.sh) in an extension page, shown in an iframe by notes.js.
//
// sketch.html?id=<problem id>. The drawing is saved in chrome.storage.local
// "sketch:<problem id>" as { elements, files, at } a moment after each change; the page that
// holds the iframe is told { type: 'boj-sketch-saved', at } so its Notes tab can say so.
const id = new URLSearchParams(location.search).get('id');
const key = `sketch:${id}`;

// Excalidraw loads its fonts from here (and would ask a CDN without it).
window.EXCALIDRAW_ASSET_PATH = chrome.runtime.getURL('third_party/excalidraw/');
const { Excalidraw, MainMenu, createElement: h, createRoot } = await import('/third_party/excalidraw/excalidraw.js');

const stored = (await chrome.storage.local.get(key))[key];

// Only a change to the drawing is saved (onChange also runs on selection, scrolling, ...).
const versionOf = (elements) => elements.reduce((sum, e) => sum + e.version, elements.length);
let saved = versionOf(stored?.elements ?? []);
let timer = 0;
let latest = null;
function save() {
  clearTimeout(timer);
  timer = 0;
  if (!latest) return;
  const at = Date.now();
  chrome.storage.local.set({ [key]: { ...latest, at } });
  latest = null;
  parent.postMessage({ type: 'boj-sketch-saved', at }, location.ancestorOrigins?.[0] ?? '*');
}
function onChange(elements, appState, files) {
  const version = versionOf(elements);
  if (version === saved) return;
  saved = version;
  const live = elements.filter((e) => !e.isDeleted);
  const used = new Set(live.map((e) => e.fileId).filter(Boolean));
  latest = { elements: live, files: Object.fromEntries(Object.entries(files).filter(([fileId]) => used.has(fileId))) };
  parent.postMessage({ type: 'boj-sketch-changed' }, location.ancestorOrigins?.[0] ?? '*');
  clearTimeout(timer);
  timer = setTimeout(save, 500);
}
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') save();
});

// Excalidraw cancels the pointer's default action, so a click in the frame would leave the
// keyboard with the BOJ page (⌘Z going to the text box there): take it first.
addEventListener(
  'pointerdown',
  () => {
    if (!document.hasFocus()) window.focus();
  },
  true,
);

// The test (test/suites/notes.mjs) reads the drawing from here.
window.sketchElements = () => window.sketchAPI?.getSceneElements() ?? [];

createRoot(document.getElementById('root')).render(
  h(
    Excalidraw,
    {
      initialData: { elements: stored?.elements ?? [], files: stored?.files ?? {}, scrollToContent: true },
      onChange,
      excalidrawAPI: (api) => {
        window.sketchAPI = api;
      },
      // The frame holds nothing else: its keys are Excalidraw's.
      handleKeyboardGlobally: true,
      // Dark mode (dark-mode.js) inverts the whole BOJ page, this frame included, so it stays light.
      theme: 'light',
      UIOptions: {
        canvasActions: { loadScene: false, saveToActiveFile: false, export: false, toggleTheme: false },
        tools: { image: false },
      },
    },
    h(
      MainMenu,
      null,
      h(MainMenu.DefaultItems.SaveAsImage),
      h(MainMenu.DefaultItems.ClearCanvas),
      h(MainMenu.DefaultItems.ChangeCanvasBackground),
      h(MainMenu.DefaultItems.Help),
    ),
  ),
);
