// Gesti sul telefono: scorrimento laterale tra le schede (Oggi ↔ Progetti ↔ Board ↔ Cerca)
// e trascinamento da sinistra per tornare indietro nelle pagine aperte da una scheda.
import { U, go, back, emit } from './store.js?v=70';

export const TABS = [['today', 'oggi'], ['projects', 'progetti'], ['board', 'board'], ['search', 'cerca']];
const SKIP = '.hscroll,.kanban,.seg,.pfilters,.fscroll,input,textarea,select,.sortable,.dash.edit,.bsheet,.scrim,.menu,.modal,.colstrip,.log,.code,.wresize,.wgrip,.shandle,.switch';

// tab: indice della scheda corrente (o -1 se è una pagina aperta da una scheda)
export function swipeDown(e, tab, backTo) {
  if (U.layout !== 'phone' || e.button > 0) return;
  if (e.target.closest(SKIP)) return;
  const wrap = e.currentTarget;
  const w = wrap.offsetWidth || 390;
  const box = wrap.getBoundingClientRect(); const scale = box.width / w || 1;
  const startX = (e.clientX - box.left) / scale;
  const isTab = tab >= 0;
  if (!isTab && startX > 40) return; // indietro solo partendo dal bordo sinistro
  const g = { x0: e.clientX, y0: e.clientY, t0: performance.now(), dx: 0, mode: null, raf: 0 };
  const apply = () => {
    g.raf = 0;
    let dx = g.dx;
    if (isTab) {
      const atStart = tab === 0 && dx > 0; const atEnd = tab === TABS.length - 1 && dx < 0;
      if (atStart || atEnd) dx *= 0.28; // resistenza ai bordi
      else dx = Math.max(-w, Math.min(w, dx)); // al massimo una schermata per gesto
    } else dx = Math.max(0, Math.min(w, dx));
    wrap.style.transform = `translate3d(${dx}px,0,0)`;
    peeks().forEach((el) => {
      const left = el.dataset.side === 'left';
      el.classList.add('swiping');
      // la pagina "indietro" scorre più lenta, come su iOS
      const x = isTab ? (left ? dx - w : dx + w) : (dx - w) * 0.3;
      el.style.transform = `translate3d(${x}px,0,0)`;
    });
  };
  const peeks = () => [...(wrap.parentElement ? wrap.parentElement.querySelectorAll(':scope > .ppeek') : [])];
  const mv = (ev) => {
    const dx = (ev.clientX - g.x0) / scale; const dy = (ev.clientY - g.y0) / scale;
    if (!g.mode) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      g.mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'h' : 'v';
      if (g.mode === 'h') { wrap.classList.add('swiping'); document.body.classList.add('kdragging'); U.peek = true; emit(); }
    }
    if (g.mode !== 'h') return;
    ev.preventDefault();
    g.dx = dx;
    if (!g.raf) g.raf = requestAnimationFrame(apply);
  };
  const up = () => {
    window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    if (g.mode !== 'h') return;
    if (g.raf) cancelAnimationFrame(g.raf);
    document.body.classList.remove('kdragging');
    const v = g.dx / Math.max(1, performance.now() - g.t0);
    const far = Math.abs(g.dx) > w * 0.33 || Math.abs(v) > 0.55;
    let target = null; let dir = 0;
    if (isTab && far) {
      if (g.dx < 0 && tab < TABS.length - 1) { target = TABS[tab + 1][1]; dir = -1; }
      if (g.dx > 0 && tab > 0) { target = TABS[tab - 1][1]; dir = 1; }
    } else if (!isTab && far && g.dx > 0) { dir = 1; target = '__back'; }
    // un clic subito dopo il gesto non deve attivare niente
    const block = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener('click', block, true); setTimeout(() => window.removeEventListener('click', block, true), 0);
    wrap.classList.remove('swiping');
    if (!target) {
      wrap.classList.add('swipe-back'); wrap.style.transform = '';
      peeks().forEach((el) => { el.classList.remove('swiping'); el.classList.add('swipe-back'); const left = el.dataset.side === 'left'; el.style.transform = `translate3d(${isTab ? (left ? -w : w) : -w * 0.3}px,0,0)`; });
      setTimeout(() => { wrap.classList.remove('swipe-back'); U.peek = false; emit(); }, 270);
      return;
    }
    wrap.classList.add('swipe-out');
    wrap.style.transform = `translate3d(${dir * w}px,0,0)`;
    const side = dir > 0 ? 'left' : 'right';
    peeks().forEach((el) => { el.classList.remove('swiping'); el.classList.add('swipe-out'); if (el.dataset.side === side) el.style.transform = 'translate3d(0,0,0)'; });
    setTimeout(() => {
      U.swipeDir = 'none'; U.peek = false;
      // torna in posizione all'istante: nessuna transizione residua mentre la nuova pagina prende il posto
      wrap.style.transition = 'none'; wrap.classList.remove('swipe-out'); wrap.style.transform = '';
      void wrap.offsetHeight;
      requestAnimationFrame(() => requestAnimationFrame(() => { wrap.style.transition = ''; }));
      if (target === '__back') back(backTo); else go(target);
      emit();
    }, 230);
  };
  window.addEventListener('pointermove', mv, { passive: false });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}
