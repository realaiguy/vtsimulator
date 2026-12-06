// Building search
import { $, esc } from '../core/dom.js';
import { TYPE_NAMES, buildings } from '../world/buildings.js';
import { walk } from '../game/player-state.js';
import { select, walkTo } from './card.js';

export const namedIds = buildings
  .map((b, i) => i)
  .filter(i => buildings[i].n)
  .sort((a, b) => buildings[a].n.localeCompare(buildings[b].n));
const searchInput = $('q');
const searchResults = $('res');
let highlighted = -1;

function showResults() {
  const s = searchInput.value.trim().toLowerCase();
  const hits = s
    ? namedIds.filter(i => buildings[i].n.toLowerCase().includes(s))
    : document.activeElement === searchInput
      ? namedIds
      : [];
  highlighted = -1;
  searchResults.innerHTML =
    hits
      .slice(0, 200)
      .map(
        i =>
          `<li><button data-i="${i}"><span>${esc(buildings[i].n)}</span><small>${esc(TYPE_NAMES[buildings[i].t] || 'Building')}</small></button></li>`,
      )
      .join('') || (s ? '<li><small style="display:block;padding:8px 10px">No match</small></li>' : '');
}

searchInput.addEventListener('input', showResults);
searchInput.addEventListener('focus', showResults);
searchInput.addEventListener('blur', () =>
  setTimeout(() => {
    if (!searchInput.value) {
      searchResults.innerHTML = '';
    }
  }, 200),
);
searchResults.addEventListener('mousedown', e => e.preventDefault());
searchResults.addEventListener('click', e => {
  const b = e.target.closest('button[data-i]');
  if (!b) {
    return;
  }
  const id = +b.dataset.i;
  searchInput.value = '';
  searchResults.innerHTML = '';
  searchInput.blur();
  if (walk.on) {
    walkTo(id);
  }
  select(id, !walk.on);
  if (innerWidth <= 700) {
    $('panel').classList.add('min');
  }
});
searchInput.addEventListener('keydown', e => {
  const bs = searchResults.querySelectorAll('button[data-i]');
  if (!bs.length) {
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    highlighted = (highlighted + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length;
    bs.forEach((b, k) => b.classList.toggle('on', k === highlighted));
    bs[highlighted].scrollIntoView({ block: 'nearest' });
  }
  if (e.key === 'Enter') {
    bs[Math.max(0, highlighted)].click();
  }
});

const hideButton = document.createElement('button');

hideButton.id = 'hide';
hideButton.textContent = 'Hide';
$('panel').appendChild(hideButton);
hideButton.onclick = () => {
  $('panel').classList.toggle('min');
  hideButton.textContent = $('panel').classList.contains('min') ? 'Menu' : 'Hide';
};
