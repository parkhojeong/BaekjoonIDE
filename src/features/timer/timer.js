// Problem timer: a stopwatch icon in the editor card's header. Set a time limit for solving
// the problem; the button then counts down ("24:13"), a thin bar along the header's bottom
// edge shows the time used, amber from half the time and red for the last tenth. When time
// is up a notice says so and the button keeps counting past it ("-01:23", red).
//
// Kept per problem in chrome.storage.local "timer:<problem id>" as { total, end } while
// running or { total, left } while paused (ms), so it survives reloads and other tabs follow.
BOJ.timer = (() => {
  const { el, ICONS } = BOJ.dom;
  const frame = BOJ.editorFrame;
  const key = `timer:${BOJ.problem.id}`;
  const PRESETS = [15, 30, 45, 60, 90, 120];
  const AMBER = '#d98200';
  const RED = '#e5534b';

  let timer = null; // { total, end } | { total, left } | null
  let warned = false; // the time's-up notice was shown for this run

  const button = frame.addButton('', { icon: ICONS.timer, title: 'Timer', side: 'right', order: 0 });
  button.id = 'boj-timer';
  const label = button.querySelector('.boj-panel-label');
  label.style.font = '12px/1 Menlo, Consolas, monospace';

  // The bar along the bottom of the card's header (the header is position: relative).
  const bar = el('div', {
    position: 'absolute', left: '0', bottom: '-1px', height: '2px', width: '0', display: 'none',
    background: '#0076c0', pointerEvents: 'none', transition: 'width .5s linear',
  }, { id: 'boj-timer-bar' });
  button.closest('#boj-panel-code-buttons')?.append(bar);

  const left = () => (timer ? (timer.end ? timer.end - Date.now() : timer.left) : 0);
  const clock = (ms) => {
    const s = Math.ceil(Math.abs(ms) / 1000);
    const h = Math.floor(s / 3600);
    const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${ms < 0 ? '-' : ''}${h ? `${h}:` : ''}${mm}:${ss}`;
  };

  function render() {
    if (!timer) {
      frame.setLabel(button, '');
      button.style.color = '';
      bar.style.display = 'none';
      button.title = 'Timer: set a time limit for this problem';
      return;
    }
    const ms = left();
    const share = ms / timer.total;
    const color = ms <= 0 || share <= 0.1 ? RED : share <= 0.5 ? AMBER : '';
    frame.setLabel(button, `${clock(ms)}${timer.end ? '' : ' ❚❚'}`);
    button.style.color = color;
    Object.assign(bar.style, {
      display: 'block', width: `${Math.min(100, (1 - Math.max(0, share)) * 100)}%`, background: color || '#0076c0',
    });
    button.title = ms <= 0 ? `Timer: time is up (${timer.total / 60000} min)`
      : `Timer: ${clock(ms)} left of ${timer.total / 60000} min${timer.end ? '' : ' (paused)'}`;
    if (ms <= 0 && timer.end && !warned) {
      warned = true;
      BOJ.toast(`Time's up: ${timer.total / 60000} min`, [['Stop timer', () => set(null)], ['Close']], 60000);
    }
  }
  setInterval(() => { if (timer?.end) render(); }, 1000);

  function set(next) {
    timer = next;
    if (next) chrome.storage.local.set({ [key]: next });
    else chrome.storage.local.remove(key);
    render();
    if (menuOpen()) fillMenu();
  }
  const start = (minutes) => {
    warned = false;
    set({ total: minutes * 60000, end: Date.now() + minutes * 60000 });
  };

  // Another tab (or a reload) changed it.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !(key in changes)) return;
    timer = changes[key].newValue ?? null;
    render();
    if (menuOpen()) fillMenu();
  });
  chrome.storage.local.get(key).then((stored) => {
    timer = stored[key] ?? null;
    warned = !!timer && left() <= 0; // already over when the page opened: no notice again
    render();
  });

  // ------------------------------------------------------------ menu

  const menu = el('div', {
    display: 'none', position: 'absolute', top: 'calc(100% + 4px)', right: '0', zIndex: 100001,
    width: '250px', boxSizing: 'border-box', padding: '10px', background: '#fff', color: '#222',
    border: '1px solid #ccc', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,.15)', font: '13px sans-serif',
  }, { id: 'boj-timer-menu' });
  button.closest('#boj-panel-code-buttons')?.append(menu);
  const menuOpen = () => menu.style.display !== 'none';
  const closeMenu = () => { menu.style.display = 'none'; };
  BOJ.dom.closeOnEscape(menuOpen, closeMenu);
  BOJ.dom.closeOnOutsideClick(menuOpen, closeMenu, menu, button);

  const small = (text, onclick, style) => el('button', {
    padding: '4px 9px', border: '1px solid #ccc', borderRadius: '6px', background: '#fff',
    cursor: 'pointer', font: '12px sans-serif', color: '#333', ...style,
  }, { textContent: text, onclick });

  function fillMenu() {
    const title = el('div', { fontWeight: 'bold', marginBottom: '8px' }, { textContent: 'Timer' });
    if (!timer) {
      const presets = el('div', { display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' });
      for (const m of PRESETS) presets.append(small(`${m} min`, () => { start(m); closeMenu(); }));
      const minutes = el('input', {
        width: '64px', padding: '4px 6px', border: '1px solid #ccc', borderRadius: '6px', font: '12px sans-serif',
      }, { type: 'number', min: '1', max: '600', placeholder: 'min', id: 'boj-timer-minutes' });
      const go = () => {
        const m = Math.round(Number(minutes.value));
        if (m >= 1 && m <= 600) { start(m); closeMenu(); } else minutes.focus();
      };
      minutes.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); go(); }
        if (e.key !== 'Escape') e.stopPropagation();
      });
      const custom = el('div', { display: 'flex', alignItems: 'center', gap: '6px' });
      custom.append(minutes, el('span', { color: '#777' }, { textContent: 'min' }),
        small('Start', go, { marginLeft: 'auto', background: '#0076c0', borderColor: '#0076c0', color: '#fff' }));
      menu.replaceChildren(title, presets, custom);
      return;
    }
    const ms = left();
    const info = el('div', { color: '#555', marginBottom: '10px' }, {
      textContent: ms <= 0 ? `Time is up (${timer.total / 60000} min)`
        : `${clock(ms)} left of ${timer.total / 60000} min${timer.end ? '' : ' · paused'}`,
    });
    const row = el('div', { display: 'flex', flexWrap: 'wrap', gap: '6px' });
    if (ms > 0) {
      row.append(timer.end
        ? small('Pause', () => set({ total: timer.total, left: left() }))
        : small('Resume', () => set({ total: timer.total, end: Date.now() + timer.left })));
    }
    row.append(
      small('+5 min', () => {
        warned = false;
        const extra = 5 * 60000;
        set(timer.end ? { total: timer.total + extra, end: Math.max(timer.end, Date.now()) + extra }
          : { total: timer.total + extra, left: timer.left + extra });
      }),
      small('Restart', () => start(timer.total / 60000)),
      small('Stop', () => { set(null); closeMenu(); }, { color: RED }),
    );
    menu.replaceChildren(title, info, row);
  }

  button.onclick = () => {
    if (menuOpen()) return closeMenu();
    fillMenu();
    menu.style.display = 'block';
    menu.querySelector('#boj-timer-minutes')?.focus();
  };

  return { start, stop: () => set(null) };
})();
