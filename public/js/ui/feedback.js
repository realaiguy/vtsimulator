// Feedback form (Tally)
import { $, MOBILE } from '../core/dom.js';
import { walk } from '../game/player-state.js';
import { unlockMouse } from '../game/flight.js';

const FORM = '2j4LR9';
let loading = null;

const loadTally = () =>
  (loading ??= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'https://tally.so/widgets/embed.js';
    s.onload = ok;
    s.onerror = fail;
    document.head.append(s);
  }));

$('feedback').onclick = async () => {
  unlockMouse();
  walk.keys = {};
  const hiddenFields = { device: MOBILE ? 'mobile' : 'desktop', browser: navigator.userAgent };
  try {
    await loadTally();
    window.Tally.openPopup(FORM, { layout: 'modal', width: 520, hiddenFields });
  } catch (e) {
    open(`https://tally.so/r/${FORM}?` + new URLSearchParams(hiddenFields), '_blank', 'noopener');
  }
};
