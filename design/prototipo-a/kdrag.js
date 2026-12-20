// Trascinamento delle schede della board: la scheda segue il puntatore, le altre si aprono e si richiudono
// in tempo reale (spostamenti diretti sugli elementi, un fotogramma alla volta), al rilascio si posa animata.
let st = null;
let report = (m) => { console.error(m); };
export function setReporter(fn) { report = fn; }
function safe(fn) { return (...a) => { try { return fn(...a); } catch (err) { report('Trascinamento non riuscito: ' + err.message); try { if (st && st.ghost) st.ghost.remove(); } catch (x) { /* */ } document.querySelectorAll('.ksrc').forEach((x) => x.classList.remove('ksrc')); document.body.classList.remove('kdragging'); st = null; return undefined; } }; }

export function cardPointerDown(e, id, onDrop) {
  if (e.button > 0) return;
  if (st) { if (st.ghost) st.ghost.remove(); st = null; }
  const card = e.currentTarget;
  if (e.pointerType === 'mouse') e.preventDefault();
  try { card.setPointerCapture(e.pointerId); } catch (x) { /* */ }
  const pre = { id, card, x0: e.clientX, y0: e.clientY, started: false, onDrop };
  const mv = safe((ev) => {
    if (!pre.started) {
      if (Math.hypot(ev.clientX - pre.x0, ev.clientY - pre.y0) < 6) return;
      begin(pre);
    }
    ev.preventDefault();
    st.x = ev.clientX; st.y = ev.clientY;
    if (!st.raf) st.raf = requestAnimationFrame(safe(frame));
  });
  const up = safe(() => {
    window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    try { card.releasePointerCapture(e.pointerId); } catch (x) { /* */ }
    if (pre.started) finish();
  });
  window.addEventListener('pointermove', mv, { passive: false });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

function begin(pre) {
  pre.started = true;
  const { card } = pre;
  const root = card.closest('.boardroot'); const app = card.closest('.app');
  const ar = app.getBoundingClientRect(); const scale = ar.width / app.offsetWidth || 1;
  const r = card.getBoundingClientRect();
  const ghost = card.cloneNode(true);
  ghost.classList.add('kghost'); ghost.removeAttribute('data-id');
  Object.assign(ghost.style, { left: (r.left - ar.left) / scale + 'px', top: (r.top - ar.top) / scale + 'px', width: r.width / scale + 'px', height: r.height / scale + 'px' });
  app.appendChild(ghost);
  card.classList.add('ksrc');
  const cols = [...root.querySelectorAll('.kcol[data-colkey]')].map((el) => ({
    el, key: el.dataset.colkey, cat: el.dataset.cat, owner: el.dataset.owner || '', rect: el.getBoundingClientRect(),
    cards: [...el.querySelectorAll('.kcard[data-id]')].filter((c) => c !== card).map((c) => { const cr = c.getBoundingClientRect(); return { el: c, id: +c.dataset.id, mid: cr.top + cr.height / 2 }; }),
  }));
  const src = cols.find((c) => c.el.contains(card));
  const srcIdx = src ? [...src.el.querySelectorAll('.kcard[data-id]')].indexOf(card) : -1;
  st = { pre, app, root, ghost, scale, ar, rect: r, cols, src, srcIdx, h: r.height / scale, gap: 8, x: pre.x0, y: pre.y0, target: null, idx: -1, raf: 0 };
  document.body.classList.add('kdragging');
  frame();
}

function frame() {
  if (!st) return;
  st.raf = 0;
  const dx = (st.x - st.pre.x0) / st.scale; const dy = (st.y - st.pre.y0) / st.scale;
  st.ghost.style.transform = `translate3d(${dx}px,${dy}px,0) rotate(${Math.max(-3, Math.min(3, dx / 60))}deg) scale(1.03)`;
  // colonna sotto il puntatore (o la più vicina in orizzontale)
  let best = null; let bd = Infinity;
  st.cols.forEach((c) => { const d = st.x < c.rect.left ? c.rect.left - st.x : st.x > c.rect.right ? st.x - c.rect.right : 0; const dv = st.y < c.rect.top - 40 || st.y > c.rect.bottom + 200 ? 1e5 : 0; if (d + dv < bd) { bd = d + dv; best = c; } });
  if (!best) return;
  let idx = 0;
  best.cards.forEach((c) => { if (st.y > c.mid) idx += 1; });
  if (best === st.target && idx === st.idx) return;
  st.target = best; st.idx = idx;
  const space = st.h + st.gap;
  st.cols.forEach((c) => {
    const isT = c === best; const isS = c === st.src;
    c.el.classList.toggle('kdrop', isT);
    c.el.style.paddingBottom = isT && !isS ? `calc(10px + ${space}px)` : '';
    c.cards.forEach((k, j) => {
      let s = 0;
      if (isS && j >= st.srcIdx) s -= space;
      if (isT && j >= idx) s += space;
      k.el.style.translate = s ? `0 ${s}px` : '';
    });
  });
}

function finish() {
  const s = st; st = null;
  if (s.raf) cancelAnimationFrame(s.raf);
  document.body.classList.remove('kdragging');
  const gr = s.ghost.getBoundingClientRect();
  const t = s.target;
  const before = t && t.cards[s.idx] ? t.cards[s.idx].id : null;
  const moved = t && !(t === s.src && (s.idx === s.srcIdx));
  const cleanup = () => {
    s.cols.forEach((c) => { c.el.classList.remove('kdrop'); c.el.style.transition = 'none'; c.el.style.paddingBottom = ''; c.cards.forEach((k) => { k.el.style.transition = 'none'; k.el.style.translate = ''; }); });
    void s.root.offsetHeight;
    s.cols.forEach((c) => { c.el.style.transition = ''; c.cards.forEach((k) => { k.el.style.transition = ''; }); });
  };
  // un clic subito dopo il rilascio non deve aprire la scheda
  const block = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
  window.addEventListener('click', block, true); setTimeout(() => window.removeEventListener('click', block, true), 0);
  if (moved) s.pre.onDrop(s.pre.id, t.key, t.cat, t.owner, before);
  requestAnimationFrame(() => {
    cleanup();
    const el = s.root.querySelector(`.kcard[data-id="${s.pre.id}"]`) || s.pre.card;
    el.classList.remove('ksrc');
    const nr = el.getBoundingClientRect();
    el.style.transition = 'none';
    el.style.translate = `${(gr.left - nr.left) / s.scale}px ${(gr.top - nr.top) / s.scale}px`;
    el.classList.add('kland');
    s.ghost.remove();
    void el.offsetHeight;
    el.style.transition = '';
    el.style.translate = '';
    setTimeout(() => el.classList.remove('kland'), 320);
  });
}
