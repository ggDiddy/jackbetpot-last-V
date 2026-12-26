(() => {
  const form = document.getElementById('kcard');
  const get = id => document.getElementById('k' + id);
  const picks = get('p'), results = get('r'), out = get('out'), error = get('error');
  const buttons = [...form.querySelectorAll('[data-size]')];
  let size;
  const reset = () => { error.textContent = ''; out.hidden = true; };
  function choose(n) {
    reset();
    size = n;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.size === n)));
    picks.placeholder = n + ' picks';
    results.placeholder = n + ' results or dashes';
  }
  buttons.forEach(b => b.onclick = () => choose(+b.dataset.size));
  const n = Number(new URLSearchParams(location.search).get('size'));
  choose([13,15,17].includes(n) ? n : 13);
  form.hidden = false;
  form.oninput = reset;
  get('clear').onclick = () => { form.reset(); reset(); picks.focus(); };
  get('example').onclick = () => {
    if ((picks.value || results.value) && !confirm('Replace your entries with a fictional example?')) return;
    picks.value = '1X21X21211X2X12X1'.slice(0,size);
    results.value = '1-22X-1212X--1-21'.slice(0,size);
    form.requestSubmit();
  };
  form.onsubmit = event => {
    event.preventDefault();
    reset();
    const clean = input => input.value.toUpperCase().replace(/\s/g,'').replace(/[?–—−]/g,'-');
    const a = clean(picks), b = clean(results);
    if (/[^1X2]/.test(a) || a.length !== size) {
      error.textContent = 'Enter exactly ' + size + ' picks using 1, X or 2. You entered ' + a.length + ' characters.';
      picks.focus(); return;
    }
    if (/[^1X2-]/.test(b) || b.length !== size) {
      error.textContent = 'Enter all ' + size + ' results using 1, X, 2 or a dash for each pending match. You entered ' + b.length + ' characters.';
      results.focus(); return;
    }
    let matched = 0, pending = 0;
    const rows = get('rows');
    rows.replaceChildren();
    [...a].forEach((pick,i) => {
      const row = document.createElement('li');
      const wait = b[i] === '-', hit = pick === b[i];
      pending += Number(wait); matched += Number(hit);
      row.className = wait ? 'wait' : hit ? 'hit' : 'miss';
      const label = document.createElement('small');
      label.textContent = '#' + (i+1) + '  ' + (wait ? '…' : hit ? '✓' : '×');
      row.append(label,pick + ' → ' + b[i]);
      row.setAttribute('aria-label','Match '+(i+1)+', pick '+pick+(wait?', pending':', result '+b[i]+(hit?', matched':', missed')));
      rows.append(row);
    });
    get('counts').textContent = matched+' matched · '+(size-matched-pending)+' missed · '+pending+' pending';
    out.hidden = false;
    out.focus({preventScroll:true});
    out.scrollIntoView({block:'nearest'});
  };
})();
