// 소스 코드 공개 as a dropdown to the right of the language select, instead of BOJ's row of
// radio buttons under it.
//
// BOJ's radios (name="code_open": 공개 / 비공개 / 맞았을 때만 공개) stay in the form, hidden, and
// are what is submitted: the dropdown only checks one of them, and follows them should the
// page change them itself. Nothing is done if the radios or the language select are missing.
(() => {
  const { el } = BOJ.dom;

  function attach() {
    const radios = [...document.querySelectorAll('input[type="radio"][name="code_open"]')];
    const language = document.getElementById('language');
    if (!radios.length || !language) return false;

    const labelOf = (radio) => (radio.closest('label')?.textContent ?? radio.value).trim();
    const select = el(
      'select',
      {
        height: '34px',
        padding: '0 6px',
        border: '1px solid #ccc',
        borderRadius: '4px',
        background: '#fff',
        color: '#333',
        font: '14px sans-serif',
        flexShrink: '0',
        cursor: 'pointer',
      },
      { id: 'boj-code-open', title: '소스 코드 공개' },
    );
    for (const radio of radios) select.append(el('option', null, { value: radio.value, textContent: labelOf(radio) }));

    const sync = () => {
      select.value = radios.find((r) => r.checked)?.value ?? radios[0].value;
    };
    sync();
    select.onchange = () => {
      const radio = radios.find((r) => r.value === select.value);
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    };
    for (const radio of radios) radio.addEventListener('change', sync);

    // Next to the language select (BOJ shows it through chosen.js, as #language_chosen).
    const shown = document.getElementById('language_chosen') ?? language;
    const cell = shown.parentElement;
    Object.assign(cell.style, { display: 'flex', alignItems: 'center', gap: '8px' });
    shown.style.flex = '0 1 auto';
    shown.after(select);

    // BOJ's own row: its form-group, or else just the radios' own boxes.
    const row = radios[0].closest('.form-group');
    if (row && !row.contains(language)) row.style.display = 'none';
    else
      for (const radio of radios) (radio.closest('.radio') ?? radio.closest('label') ?? radio).style.display = 'none';
    return true;
  }

  // chosen.js builds #language_chosen after the page's scripts run: wait a little for it.
  if (document.getElementById('language_chosen') || !document.getElementById('language')) attach();
  else {
    let done = false;
    const watch = new MutationObserver(() => {
      if (done || !document.getElementById('language_chosen')) return;
      done = true;
      watch.disconnect();
      attach();
    });
    watch.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => {
      if (!done) {
        done = true;
        watch.disconnect();
        attach();
      }
    }, 1500);
  }
})();
