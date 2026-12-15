// Problem timer: on the right of the row with Run and 제출, its controls laid out in the row.
//  - not running: a stopwatch, minutes (typed; the last started with) and Start
//  - running: the time left ("24:13") over a thin bar of the time used, then pause / resume,
//    +5 min, restart and stop. Amber from half the time, red for the last tenth; when time is
//    up a notice says so and the time keeps counting past it ("-01:23", red).
//
// Kept per problem in chrome.storage.local "timer:<problem id>" as { total, end } while
// running or { total, left } while paused (ms), so it survives reloads and other tabs follow.
// The minutes last started with are kept in "timerMinutes".
BOJ.timer = (() => {
  const { el, ICONS } = BOJ.dom;
  const key = `timer:${BOJ.problem.id}`;
  const BLUE = '#0076c0';
  const AMBER = '#d98200';
  const RED = '#e5534b';

  let timer = null; // { total, end } | { total, left } | null
  let warned = false; // the time's-up notice was shown for this run

  // ------------------------------------------------------------ the parts

  const box = el(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      gap: '4px',
      marginLeft: 'auto',
      order: '20',
      font: '13px sans-serif',
      color: '#555',
    },
    { id: 'boj-timer' },
  );
  const icon = el('span', { display: 'inline-flex', marginRight: '2px' }, { title: 'Timer' });
  icon.insertAdjacentHTML('beforeend', ICONS.timer);

  const small = (text, title, onclick, id) =>
    el(
      'button',
      {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: '28px',
        height: '28px',
        padding: '0 8px',
        border: '1px solid #d6d6d6',
        borderRadius: '6px',
        background: '#f7f7f7',
        cursor: 'pointer',
        font: '12px sans-serif',
        color: '#444',
      },
      { textContent: text, title, onclick, id },
    );

  // Not running.
  const minutes = el(
    'input',
    {
      width: '60px',
      height: '28px',
      boxSizing: 'border-box',
      padding: '0 4px 0 6px',
      border: '1px solid #d6d6d6',
      borderRadius: '6px',
      font: '13px sans-serif',
      textAlign: 'right',
    },
    { type: 'number', min: '1', max: '600', value: '30', id: 'boj-timer-minutes', title: 'Minutes' },
  );
  const unit = el('span', { color: '#777', margin: '0 2px' }, { textContent: 'min' });
  const startButton = small('Start', 'Start the timer', () => start(Number(minutes.value)), 'boj-timer-start');
  Object.assign(startButton.style, { background: BLUE, borderColor: BLUE, color: '#fff' });
  minutes.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      startButton.click();
    }
    if (e.key !== 'Escape') e.stopPropagation();
  });
  const idle = el('div', { display: 'flex', alignItems: 'center', gap: '4px' });
  idle.append(minutes, unit, startButton);

  // Running (or paused, or over).
  const time = el('span', { font: '600 14px/1 Menlo, Consolas, monospace', color: '#333' }, { id: 'boj-timer-time' });
  const track = el('div', {
    width: '100%',
    height: '3px',
    borderRadius: '2px',
    background: '#e6e6e6',
    overflow: 'hidden',
  });
  const bar = el(
    'div',
    { height: '100%', width: '0', background: BLUE, transition: 'width .5s linear' },
    { id: 'boj-timer-bar' },
  );
  track.append(bar);
  const clockBox = el('div', {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: '3px',
    minWidth: '58px',
    margin: '0 4px',
  });
  clockBox.append(time, track);
  const pauseButton = small('❚❚', 'Pause', () => set({ total: timer.total, left: left() }), 'boj-timer-pause');
  const resumeButton = small(
    '▶',
    'Resume',
    () => set({ total: timer.total, end: Date.now() + timer.left }),
    'boj-timer-resume',
  );
  const addButton = small(
    '+5',
    'Add 5 minutes',
    () => {
      warned = false;
      const extra = 5 * 60000;
      set(
        timer.end
          ? { total: timer.total + extra, end: Math.max(timer.end, Date.now()) + extra }
          : { total: timer.total + extra, left: timer.left + extra },
      );
    },
    'boj-timer-add',
  );
  const restartButton = small('↺', 'Start again', () => start(timer.total / 60000), 'boj-timer-restart');
  const stopButton = small('■', 'Stop the timer', () => set(null), 'boj-timer-stop');
  stopButton.style.color = RED;
  const running = el('div', { display: 'none', alignItems: 'center', gap: '4px' });
  running.append(clockBox, pauseButton, resumeButton, addButton, restartButton, stopButton);

  box.append(icon, idle, running);
  BOJ.editorFrame.actions.append(box);

  // ------------------------------------------------------------ state

  const left = () => (timer ? (timer.end ? timer.end - Date.now() : timer.left) : 0);
  const clock = (ms) => {
    const s = Math.ceil(Math.abs(ms) / 1000);
    const h = Math.floor(s / 3600);
    const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${ms < 0 ? '-' : ''}${h ? `${h}:` : ''}${mm}:${ss}`;
  };
  const show = (node, on) => {
    node.style.display = on ? 'flex' : 'none';
  };

  function render() {
    show(idle, !timer);
    show(running, !!timer);
    if (!timer) {
      icon.style.color = '';
      return;
    }
    const ms = left();
    const share = ms / timer.total;
    const color = ms <= 0 || share <= 0.1 ? RED : share <= 0.5 ? AMBER : '';
    time.textContent = clock(ms);
    time.style.color = color || (timer.end ? '#333' : '#999');
    icon.style.color = color;
    bar.style.width = `${Math.min(100, (1 - Math.max(0, share)) * 100)}%`;
    bar.style.background = color || BLUE;
    time.title =
      ms <= 0
        ? `Time is up (${timer.total / 60000} min)`
        : `${clock(ms)} left of ${timer.total / 60000} min${timer.end ? '' : ' (paused)'}`;
    show(pauseButton, !!timer.end && ms > 0);
    show(resumeButton, !timer.end);
    if (ms <= 0 && timer.end && !warned) {
      warned = true;
      BOJ.toast(`Time's up: ${timer.total / 60000} min`, [['Stop timer', () => set(null)], ['Close']], 60000);
    }
  }
  setInterval(() => {
    if (timer?.end) render();
  }, 1000);

  function set(next) {
    timer = next;
    if (next) chrome.storage.local.set({ [key]: next });
    else chrome.storage.local.remove(key);
    render();
  }
  function start(m) {
    m = Math.round(m);
    if (!(m >= 1 && m <= 600)) {
      minutes.focus();
      return;
    }
    warned = false;
    chrome.storage.local.set({ timerMinutes: m });
    set({ total: m * 60000, end: Date.now() + m * 60000 });
  }

  // Another tab (or a reload) changed it.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !(key in changes)) return;
    timer = changes[key].newValue ?? null;
    render();
  });
  chrome.storage.local.get([key, 'timerMinutes']).then((stored) => {
    timer = stored[key] ?? null;
    if (stored.timerMinutes) minutes.value = String(stored.timerMinutes);
    warned = !!timer && left() <= 0; // already over when the page opened: no notice again
    render();
  });

  return { start, stop: () => set(null) };
})();
