const form = document.querySelector('.tool form');
const result = form.querySelector('output');
form.addEventListener('input', () => result.textContent = '');
form.addEventListener('submit', event => {
  event.preventDefault();
  if (form.id === 'clock') {
    const [hour, minute] = form.querySelector('input').value.split(':');
    const localHour = Number(hour) + 3;
    result.textContent = String(localHour % 24).padStart(2, '0') + ':' + minute + ' EAT · ' + (localHour >= 24 ? 'next day' : 'same day');
    return;
  }
  const [picks, scores] = [...form.querySelectorAll('input')].map(el => el.value.toUpperCase().replace(/\s/g, ''));
  if (!picks || picks.length !== scores.length || /[^1X2]/.test(picks + scores)) {
    result.textContent = 'Use the same number of outcomes on both lines. Only 1, X and 2 are valid.';
    return;
  }
  const misses = [...picks].flatMap((pick, i) => pick === scores[i] ? [] : [i+1]);
  result.textContent = (picks.length - misses.length) + ' of ' + picks.length + ' correct.' + (misses.length ? ' Missed rows ' + misses.join(', ') + '.' : '');
});
