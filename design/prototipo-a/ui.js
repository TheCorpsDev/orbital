// Componenti condivisi del prototipo.
import { html, useState, useEffect, useRef, useLayoutEffect } from './lib.js?v=70';
import { U, S, close, openMenu, update, emit, P, pc, letter, CI, KIND, PRIO, CAT_DOT, colsFor, ownerName, ownerColor, taskCol } from './store.js?v=70';

export const Ic = ({ n, s, cls }) => html`<i class=${'ic ic-' + String(n || '').replace(/^ic-/, '') + (s ? ' ' + s : '') + (cls ? ' ' + cls : '')} aria-hidden="true"></i>`;

export const Mark = ({ size = 26, color = '#fff' }) => html`<svg width=${size} height=${size} viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="none" stroke=${color} stroke-width="2.5" opacity="0.55"></circle><circle cx="24" cy="24" r="11.5" fill="none" stroke=${color} stroke-width="2.5"></circle><circle cx="24" cy="24" r="5.5" fill=${color}></circle><circle cx="32.8" cy="16.6" r="3.2" fill="#F2B95B"></circle><circle cx="11.8" cy="38.6" r="3" fill=${color}></circle></svg>`;
export const Tile = ({ size = 32, r = 9 }) => html`<span style=${`width:${size}px;height:${size}px;border-radius:${r}px;background:#2346D6;display:grid;place-items:center;flex:none;box-shadow:0 6px 14px -6px #2346D6`}><${Mark} size=${Math.round(size * 0.8)} /></span>`;

export const PT = ({ p, s = '', style }) => html`<span class=${'pt ' + s + ' ' + pc(p)} style=${style}>${p && p.logo ? html`<${Ic} n="image" />` : letter(p ? p.name : '?')}</span>`;
export const OwnerTile = ({ owner, s = 's' }) => {
  const c = ownerColor(owner);
  return html`<span class=${'pt ' + s + ' pc-' + c}>${letter(ownerName(owner))}</span>`;
};

export function Btn({ kind = '', size = '', icon, children, onClick, label, disabled, w, title, cls = '' }) {
  const k = { p: 'btn-p', q: 'btn-q', ok: 'btn-ok', d: 'btn-d' }[kind] || '';
  return html`<button type="button" class=${['btn', k, size ? 'btn-' + size : '', w ? 'btn-w' : '', cls].join(' ')} onClick=${onClick} aria-label=${label} disabled=${disabled} title=${title} style=${disabled ? 'opacity:.5;pointer-events:none' : ''}>${icon ? html`<${Ic} n=${icon} s="s" />` : null}${children}</button>`;
}
export const IB = ({ icon, label, onClick, q = true, lg, cls = '', children }) => html`<button type="button" class=${'ibtn ' + (q ? 'q ' : '') + (lg ? 'lg ' : '') + cls} onClick=${onClick} aria-label=${label} title=${label}><${Ic} n=${icon} />${children}</button>`;

export const Badge = ({ c = '', icon, children, style }) => html`<span class=${'badge ' + c} style=${style}>${icon ? html`<${Ic} n=${icon} />` : null}${children}</span>`;
export const CiBadge = ({ ci, short }) => { const m = CI[ci] || CI.none; return html`<${Badge} c=${m.b} icon=${m.i.split(' ')[0]}>${short ? '' : m.l}</${Badge}>`; };
export const KindBadge = ({ k }) => html`<${Badge} c=${KIND[k]}>${k}</${Badge}>`;
export const PrioBadge = ({ p }) => html`<${Badge} c=${PRIO[p][1]}>${PRIO[p][0]}</${Badge}>`;

export const Switch = ({ on, onChange, label }) => html`<button type="button" role="switch" aria-checked=${on ? 'true' : 'false'} class=${'switch' + (on ? ' on' : '')} aria-label=${label} onClick=${() => onChange(!on)}></button>`;
export const Check = ({ on, onChange, label, round }) => html`<button type="button" role="checkbox" aria-checked=${on ? 'true' : 'false'} class=${'check' + (on ? ' on' : '') + (round ? ' round' : '')} aria-label=${label} onClick=${(e) => { e.stopPropagation(); onChange(!on); }}>${on ? html`<${Ic} n="check" s="s" />` : null}</button>`;

export function Seg({ value, options, onChange, lg, full, label }) {
  return html`<div class=${'seg' + (lg ? ' lg' : '')} style=${full ? 'width:100%' : ''} role="tablist" aria-label=${label}>
    ${options.map(([v, l, n]) => html`<button type="button" role="tab" aria-selected=${value === v} class=${value === v ? 'on' : ''} style=${full ? 'flex:1' : ''} onClick=${() => onChange(v)}>${l}${n !== undefined ? html` <span class="mono muted">${n}</span>` : null}</button>`)}
  </div>`;
}

export function Tabs({ value, options, onChange }) {
  return html`<div class="tabs" role="tablist">${options.map(([v, l, n]) => html`<button type="button" role="tab" aria-selected=${value === v} class=${value === v ? 'on' : ''} onClick=${() => onChange(v)}>${l}${n ? html` <span class="mono muted sm">${n}</span>` : null}</button>`)}</div>`;
}

export const Bars = ({ s, l }) => html`<div class=${'bars' + (l ? ' l' : '')}>${(s || '').split('').map((b) => html`<i class=${b === 'o' ? '' : b}></i>`)}</div>`;
export const Ring = ({ p, c, children, size }) => html`<div class="ring" style=${`--p:${p};--c:${c || 'var(--ok)'}` + (size ? `;width:${size}px;height:${size}px;--rt:${Math.max(6, Math.round(size * 0.1))}px` : '')}><span>${children}</span></div>`;
export const Dot = ({ c }) => html`<span class=${'dot ' + (c || '')}></span>`;

// Menu a tendina: bottone che apre un elenco (selezione singola o multipla)
export function Dropdown({ label, items, icon, chip = true, alignRight, width, cls = '', title }) {
  const ref = useRef(null);
  return html`<button type="button" ref=${ref} class=${(chip ? 'chip ' : 'btn ') + cls} aria-haspopup="menu" onClick=${() => openMenu(ref.current, items, { alignRight, width, title })}>${icon ? html`<${Ic} n=${icon} s="s" />` : null}${label}<${Ic} n="down" s="s" /></button>`;
}
export function MenuLayer() {
  const m = U.menu;
  const mref = useRef(null);
  useLayoutEffect(() => {
    const el = mref.current; if (!el || !m) return;
    const h = el.offsetHeight; const room = m.appH - 8;
    if (m.top + h > room && m.above - h >= 8) { el.style.top = (m.above - h) + 'px'; el.style.transformOrigin = 'bottom left'; }
    else if (m.top + h > room) { el.style.top = Math.max(8, room - h) + 'px'; }
  });
  useEffect(() => {
    if (!m) return undefined;
    const h = (e) => { if (!e.target.closest('.menu') && !e.target.closest('[aria-haspopup]')) { U.menu = null; emit(); } };
    const k = (e) => { if (e.key === 'Escape') { U.menu = null; emit(); } };
    setTimeout(() => document.addEventListener('pointerdown', h), 0);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('pointerdown', h); document.removeEventListener('keydown', k); };
  }, [m]);
  if (!m) return null;
  return html`<div ref=${mref} class="menu glass-x pop" role="menu" style=${`top:${m.top}px;left:${m.left}px;width:${m.width}px;max-height:${Math.max(160, m.appH - 16)}px`}>
    ${m.title ? html`<div class="mh">${m.title}</div>` : null}
    ${(typeof m.items === 'function' ? m.items() : m.items).map((it) => it === '-' ? html`<div class="sep"></div>` : it.header ? html`<div class="mh">${it.header}</div>` : html`<button type="button" role="menuitem" class=${'mi' + (it.on ? ' on' : '') + (it.danger ? ' c-fail' : '')} onClick=${() => { if (!it.keep) U.menu = null; it.onSelect && it.onSelect(); emit(); }}>
      ${it.multi ? html`<span class=${'check' + (it.on ? ' on' : '')} style="width:18px;height:18px">${it.on ? html`<${Ic} n="check" s="s" />` : null}</span>` : null}
      ${it.dot ? html`<span class=${'dot ' + it.dot}></span>` : null}${it.tile || null}${it.icon ? html`<${Ic} n=${it.icon} s="s" cls="muted" />` : null}
      <span class="grow">${it.badge ? html`<span class=${'badge ' + it.badge}>${it.label}</span>` : it.label}${it.hint ? html`<span class="muted xs" style="display:block">${it.hint}</span>` : null}</span>
      ${it.on && !it.multi ? html`<${Ic} n="check" s="s" />` : null}</button>`)}
      ${m.footer ? (() => { const f = m.footer(); return html`<div class="sep"></div><div class="row between" style="padding:6px 10px 4px"><span class="muted xs">${f.count} selezionati</span><button type="button" class="btn btn-sm btn-q acc" style="height:26px" onClick=${() => { f.clear(); emit(); }}>Azzera</button></div>`; })() : null}
  </div>`;
}

// Finestra: modale centrata su desktop/tablet, foglio dal basso su telefono
export function Modal({ title, children, footer, onClose, wide, icon, sub, noPad, phoneFull }) {
  const phone = U.layout === 'phone';
  const doClose = onClose || close;
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') doClose(); }; document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, []);
  if (phone) {
    return html`<div class="scrim" style="padding:0" onClick=${doClose}></div>
      <div class="bsheet slide-u" role="dialog" aria-modal="true" aria-label=${title} style=${phoneFull ? 'height:94%;max-height:94%' : 'max-height:92%'}>
        <div class="grab"></div>
        <div class="row" style="padding:4px 12px 6px 20px">${icon ? html`<${Ic} n=${icon} cls="acc" />` : null}<div class="col grow"><span class="md" style="font-size:17px">${title}</span>${sub ? html`<span class="muted sm">${sub}</span>` : null}</div><${IB} icon="x" label="Chiudi" onClick=${doClose} /></div>
        <div class="scroll col" style=${'flex:1;gap:14px;' + (noPad ? '' : 'padding:6px 20px 16px')}>${children}</div>
        ${footer ? html`<div class="row wrap" style="padding:12px 16px calc(14px + env(safe-area-inset-bottom,0px));gap:8px;border-top:1px solid var(--line);justify-content:flex-end">${footer}</div>` : html`<div style="height:20px"></div>`}
      </div>`;
  }
  return html`<div class="scrim" onClick=${(e) => { if (e.target === e.currentTarget) doClose(); }}>
    <div class="modal pop col" role="dialog" aria-modal="true" aria-label=${title} style=${'width:min(' + (wide ? wide : 540) + 'px,100%);max-height:calc(100% - 40px)'}>
      <div class="row" style="padding:18px 16px 10px 24px">${icon ? html`<${Ic} n=${icon} cls="acc" />` : null}<div class="col grow"><h2 class="lg">${title}</h2>${sub ? html`<span class="muted sm">${sub}</span>` : null}</div><${IB} icon="x" label="Chiudi" onClick=${doClose} /></div>
      <div class="scroll col" style=${'flex:1;gap:14px;' + (noPad ? '' : 'padding:8px 24px 18px')}>${children}</div>
      ${footer ? html`<div class="row wrap" style="padding:14px 20px;gap:8px;border-top:1px solid var(--line);justify-content:flex-end">${footer}</div>` : null}
    </div>
  </div>`;
}

export function ConfirmDlg({ title, body, okLabel = 'Conferma', danger, onOk, extra, icon }) {
  const [x, setX] = useState(extra ? extra.initial : null);
  return html`<${Modal} title=${title} icon=${icon || (danger ? 'alert' : null)} footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind=${danger ? '' : 'p'} cls=${danger ? 'btn-danger' : ''} onClick=${() => { close(); onOk(x); }}>${okLabel}</${Btn}>`}>
    ${body ? html`<p class="t2" style="line-height:1.55">${body}</p>` : null}
    ${extra ? extra.render(x, setX) : null}
  </${Modal}>`;
}

export function Empty({ icon = 'inbox', title, body, action }) {
  return html`<div class="col pop" style="align-items:center;text-align:center;padding:48px 20px;gap:10px">
    <span class="badge" style="width:56px;height:56px;padding:0;justify-content:center;border-radius:18px"><${Ic} n=${icon} s="l" /></span>
    <span class="md">${title}</span>${body ? html`<span class="muted" style="max-width:420px;line-height:1.5">${body}</span>` : null}${action || null}
  </div>`;
}

export function Field({ id, label, hint, children, error }) {
  return html`<div class="col" style="gap:6px"><label class="label" for=${id} style="margin:0">${label}</label>${children}${error ? html`<span class="c-fail sm">${error}</span>` : hint ? html`<span class="muted sm">${hint}</span>` : null}</div>`;
}

export function ColorPick({ value, onChange, auto, label }) {
  const opts = ['blue', 'violet', 'green', 'orange', 'pink', 'teal', 'yellow', 'gray'];
  return html`<div class="row wrap" style="gap:8px" role="radiogroup" aria-label=${label}>
    ${auto ? html`<button type="button" class=${'swatch' + (!value ? ' on' : '')} style="background:conic-gradient(#3B82F6,#8B5CF6,#16A34A,#EA580C,#3B82F6)" aria-label=${auto} title=${auto} onClick=${() => onChange('')}></button>` : null}
    ${opts.map((c) => html`<button type="button" role="radio" aria-checked=${value === c} class=${'swatch pc-' + c + (value === c ? ' on' : '')} aria-label=${'Colore ' + c} title=${c} onClick=${() => onChange(c)}>${value === c ? html`<${Ic} n="check" s="s" />` : null}</button>`)}
  </div>`;
}

export function Pager({ page, total, per, onPage }) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (total <= per) return null;
  const from = (page - 1) * per + 1; const to = Math.min(total, page * per);
  return html`<div class="row between" style="padding:10px 4px" aria-label="Pagine dell'elenco"><span class="muted sm">${from}–${to} di ${total}</span><div class="row" style="gap:4px"><${IB} icon="left" label="Pagina precedente" q=${false} onClick=${() => onPage(Math.max(1, page - 1))} />${Array.from({ length: pages }, (_, i) => html`<button type="button" class=${'kbtn' + (page === i + 1 ? ' b' : '')} style=${page === i + 1 ? 'background:var(--accent);color:#fff;border-color:transparent' : ''} aria-label=${'Pagina ' + (i + 1)} onClick=${() => onPage(i + 1)}>${i + 1}</button>`)}<${IB} icon="right" label="Pagina successiva" q=${false} onClick=${() => onPage(Math.min(pages, page + 1))} /></div></div>`;
}

// tessera di un task (board, elenchi)
export function TaskCard({ t, onOpen, drag, pd }) {
  const p = t.owner[0] === 'p' ? P(t.owner[1]) : null;
  const done = t.checklist.filter((c) => c[1]).length;
  return html`<button type="button" class=${'kcard' + (drag && drag.cls ? ' ' + drag.cls : '')} data-id=${pd ? t.id : null} draggable="false" onPointerDown=${pd} onClick=${onOpen}>
    <div class="row" style="gap:6px"><${OwnerTile} owner=${t.owner} /><span class="muted sm grow ellipsis">${ownerName(t.owner)}${t.owner[0] === 'a' ? ' · area' : ''}</span><${PrioBadge} p=${t.prio} /></div>
    <span class="b" style="line-height:1.35">${t.title}</span>
    <div class="row wrap" style="gap:8px"><${Badge}>${t.type === 'fix' ? 'Fix' : 'Feature'}</${Badge}>
      ${t.checklist.length ? html`<span class=${'sm row ' + (done === t.checklist.length ? 'c-ok' : 'muted')} style="gap:4px"><${Ic} n="checkc" s="s" />${done}/${t.checklist.length}</span>` : null}
      ${t.files.length ? html`<span class="muted sm row" style="gap:3px"><${Ic} n="clip" s="s" />${t.files.length}</span>` : null}
      ${t.group ? html`<span class="muted sm row" style="gap:3px"><${Ic} n="layers" s="s" />gruppo</span>` : null}
      <span class="grow"></span>${t.link ? html`<span class="muted sm mono">${t.link[0] === 'run' ? 'run ' : t.link[0] === 'pr' ? 'PR ' : ''}#${t.link[1]}</span>` : null}</div>
  </button>`;
}

export const ColDot = ({ col }) => html`<span class=${'dot ' + (col.color ? 'd-' + col.color : CAT_DOT[col.cat])}></span>`;

export function useNow(ms) { const [, f] = useState(0); useEffect(() => { const i = setInterval(() => f((x) => x + 1), ms); return () => clearInterval(i); }, []); }

export { taskCol, colsFor };

// Elenco riordinabile fluido: la riga presa segue il puntatore e le altre scivolano in tempo reale.
// Lo spostamento avviene direttamente sugli elementi a ogni fotogramma; al rilascio si salva l'ordine
// e la riga si posa nel nuovo posto senza scatti. Mouse e tocco dalla maniglia, frecce da tastiera.
export function Sortable({ items, keyOf, onMove, render, cls = '', style = '' }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const pending = useRef(null);
  useLayoutEffect(() => {
    const p = pending.current; if (!p || !ref.current) return;
    pending.current = null;
    const rows = [...ref.current.children];
    rows.forEach((el) => { el.style.transition = 'none'; el.style.translate = ''; el.classList.remove('sdrag'); });
    const el = rows.find((r) => r.dataset.key === p.key);
    if (el) { el.style.translate = `0 ${p.off}px`; el.classList.add('ssettle'); }
    void ref.current.offsetHeight;
    requestAnimationFrame(() => { rows.forEach((r) => { r.style.transition = ''; }); if (el) { el.style.translate = ''; setTimeout(() => el.classList.remove('ssettle'), 280); } });
  });
  const place = (d) => {
    const shift = d.hs[d.idx] + d.gap;
    d.rows.forEach((el, j) => {
      if (j === d.idx) return;
      let tr = 0;
      if (j > d.idx && j <= d.target) tr = -shift;
      else if (j < d.idx && j >= d.target) tr = shift;
      el.style.translate = tr ? `0 ${tr}px` : '';
    });
  };
  const step = (d) => {
    const last = d.tops.length - 1;
    d.dy = Math.max(d.tops[0] - d.tops[d.idx] - 16, Math.min(d.tops[last] + d.hs[last] - d.tops[d.idx] - d.hs[d.idx] + 16, (d.y - d.y0) / d.scale));
    d.rows[d.idx].style.translate = `0 ${d.dy}px`;
    const center = d.tops[d.idx] + d.dy + d.hs[d.idx] / 2;
    let t = 0;
    for (let j = 0; j < d.tops.length; j += 1) if (j !== d.idx && center > d.tops[j] + d.hs[j] / 2) t += 1;
    if (t !== d.target) { d.target = t; place(d); }
  };
  const onMoveWin = (e) => {
    const d = drag.current; if (!d) return;
    e.preventDefault();
    d.y = e.clientY;
    if (d.raf) return;
    d.raf = requestAnimationFrame(() => { d.raf = 0; step(d); });
  };
  const onUpWin = () => {
    const d = drag.current; if (!d) return;
    drag.current = null;
    window.removeEventListener('pointermove', onMoveWin); window.removeEventListener('pointerup', onUpWin); window.removeEventListener('pointercancel', onUpWin);
    if (d.raf) { cancelAnimationFrame(d.raf); d.raf = 0; }
    step(d);
    ref.current && ref.current.classList.remove('sorting');
    const { idx, target, tops, hs, dy } = d;
    const visual = tops[idx] + dy;
    const newTop = target > idx ? tops[target] + hs[target] - hs[idx] : tops[target];
    if (target === idx) {
      const el = d.rows[idx]; el.classList.remove('sdrag'); el.classList.add('ssettle'); el.style.translate = ''; d.rows.forEach((r) => { r.style.translate = ''; });
      setTimeout(() => el.classList.remove('ssettle'), 280);
      return;
    }
    pending.current = { key: String(keyOf(items[idx])), off: visual - newTop };
    onMove(idx, target);
  };
  const start = (e, i) => {
    if (e.button > 0 || drag.current) return;
    e.preventDefault();
    const rows = [...ref.current.children];
    const box = ref.current.getBoundingClientRect();
    const scale = box.height / (ref.current.offsetHeight || 1) || 1;
    const tops = rows.map((r) => (r.getBoundingClientRect().top - box.top) / scale); const hs = rows.map((r) => r.getBoundingClientRect().height / scale);
    const gap = rows.length > 1 ? Math.max(0, tops[1] - tops[0] - hs[0]) : 0;
    drag.current = { idx: i, y0: e.clientY, y: e.clientY, dy: 0, scale, tops, hs, gap, target: i, rows, raf: 0 };
    rows[i].classList.add('sdrag');
    ref.current.classList.add('sorting');
    window.addEventListener('pointermove', onMoveWin, { passive: false });
    window.addEventListener('pointerup', onUpWin);
    window.addEventListener('pointercancel', onUpWin);
  };
  const key = (e, i) => {
    if (e.key === 'ArrowUp' && i > 0) { e.preventDefault(); onMove(i, i - 1); }
    if (e.key === 'ArrowDown' && i < items.length - 1) { e.preventDefault(); onMove(i, i + 1); }
  };
  return html`<div ref=${ref} class=${'sortable ' + cls} style=${style}>
    ${items.map((it, i) => {
      const k = String(keyOf(it));
      const handle = { onPointerDown: (e) => start(e, i), onKeyDown: (e) => key(e, i), class: 'shandle', 'aria-roledescription': 'maniglia di trascinamento' };
      return html`<div key=${k} data-key=${k} class="srow">${render(it, i, handle)}</div>`;
    })}
  </div>`;
}
