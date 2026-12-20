// Board dei task e impostazioni della board.
import { html, useState, useRef, useLayoutEffect } from './lib.js?v=70';
import { S, U, update, emit, go, open, close, toast, P, area, projects, tagOf, colsFor, taskCol, moveTask, ownerName, ownerColor, newTaskDraft, confirmDialog, CAT_LABEL, CAT_DOT, openMenu, letter } from './store.js?v=70';
import { Ic, PT, OwnerTile, Btn, IB, Badge, Seg, Empty, Dropdown, TaskCard, ColDot, Modal, Field, ColorPick, Switch } from './ui.js?v=70';
import { Screen, Section, isPhone } from './screen.js?v=70';
import { CATEGORIES } from './data.js?v=70';
import { cardPointerDown, setReporter } from './kdrag.js?v=70';
setReporter((m) => toast(m, { kind: 'fail', ms: 8000 }));

if (!U.bf) U.bf = {};
const BF = () => Object.assign({ tags: [], owners: [], cats: [], pri: [], types: [], q: '', lanes: false, cat: 'todo', more: [] }, U.bf);
const okey = (o) => o[0] + ':' + o[1];

function filtered(f) {
  return S.tasks.filter((t) => {
    if (t.owner[0] === 'p' && (!P(t.owner[1]) || P(t.owner[1]).archived)) return false;
    if (f.owners.length && !f.owners.includes(okey(t.owner))) return false;
    if (f.tags.length && !(t.owner[0] === 'p' && P(t.owner[1]).tags.some((x) => f.tags.includes(x)))) return false;
    if (f.cats.length && !f.cats.includes(t.cat)) return false;
    if (f.pri.length && !f.pri.includes(t.prio)) return false;
    if (f.types.length && !f.types.includes(t.type)) return false;
    if (f.q && !t.title.toLowerCase().includes(f.q.toLowerCase())) return false;
    return true;
  });
}
const owners = () => [...projects().map((p) => ['p', p.id]), ...S.areas.map((a) => ['a', a.id])];

function moveMenu(el, t) {
  const cols = colsFor(t.owner);
  openMenu(el, [{ header: 'Sposta in' }, ...cols.map((c) => ({ label: c.name, dot: c.color ? 'd-' + c.color : CAT_DOT[c.cat], on: taskCol(t).id === c.id, onSelect: () => { moveTask(t.id, c.id); toast('Task spostato in ' + c.name); } }))], { alignRight: true, width: 220 });
}

// la board occupa l'altezza rimasta nello schermo: le colonne scorrono dentro, la pagina no
function useBoardFit() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    let sc = el.parentElement;
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    if (!sc) return undefined;
    const fit = () => {
      const k = el.querySelector('.kfit'); if (!k) return;
      const scale = (sc.getBoundingClientRect().height / sc.offsetHeight) || 1;
      const top = (k.getBoundingClientRect().top - sc.getBoundingClientRect().top) / scale + sc.scrollTop;
      const pb = parseFloat(getComputedStyle(sc).paddingBottom) || 0;
      el.style.setProperty('--kh', Math.max(320, Math.floor(sc.clientHeight - top - Math.min(pb, 24) - 8)) + 'px');
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(sc); ro.observe(el);
    return () => ro.disconnect();
  });
  return ref;
}

function Column({ col, tasks, ownerHint, f, setF, fill }) {
  const key = (ownerHint ? okey(ownerHint) + '/' : '') + col.id;
  const limit = fill || f.more.includes(key) ? 999 : 6;
  return html`<div class="kcol" data-colkey=${col.id} data-cat=${col.cat} data-owner=${ownerHint ? okey(ownerHint) : ''} style="min-height:200px">
    <div class="row" style="padding:4px 6px 2px"><${ColDot} col=${col} /><span class="b">${col.name}</span><span class="muted mono sm">${tasks.length}</span><span class="grow"></span><button type="button" class="ibtn q" style="width:30px;height:30px" aria-label=${'Aggiungi task in ' + col.name} onClick=${() => open('task', { draft: newTaskDraft({ owner: ownerHint || (f.owners.length === 1 ? f.owners[0].split(':') : ['p', 'orbital']), cat: col.cat, col: col.id }) })}><${Ic} n="plus" s="s" /></button></div>
    ${fill ? html`<div class="kbody">${tasks.map((t) => html`<${TaskCard} t=${t} key=${t.id} onOpen=${() => open('task', { id: t.id })} pd=${(e) => cardPointerDown(e, t.id, dropCard)} />`)}</div>`
      : tasks.slice(0, limit).map((t) => html`<${TaskCard} t=${t} key=${t.id} onOpen=${() => open('task', { id: t.id })} pd=${(e) => cardPointerDown(e, t.id, dropCard)} />`)}
    ${tasks.length > limit ? html`<${Btn} size="sm" kind="q" w=${true} onClick=${() => setF({ more: f.more.concat(key) })}>Mostra altri ${Math.min(6, tasks.length - limit)} · ne restano ${tasks.length - limit}</${Btn}>` : null}
    ${!tasks.length ? html`<div class="muted sm kempty" style="text-align:center;padding:18px 0">Nessun task</div>` : null}
  </div>`;
}
// rilascio di una scheda: colonna (per id, o per significato se il task ha colonne diverse) e posizione
function dropCard(id, colId, cat, owner, beforeId) {
  const t = S.tasks.find((x) => x.id === id); if (!t) return;
  const cols = colsFor(t.owner);
  const target = cols.find((c) => c.id === colId) || cols.find((c) => c.cat === cat) || cols[0];
  moveTask(id, target.id, beforeId);
  toast('Task spostato in ' + target.name, { ms: 1600 });
}

// ---------- barra dei filtri: ricerca, poi Tag · Ambito · Priorità · Tipo · Stato a scelta multipla ----------
const PRI_OPTS = [['low', 'Bassa', 'b-ok'], ['medium', 'Media', 'b-warn'], ['high', 'Alta', 'b-fail']];
const TYPE_OPTS = [['fix', 'Fix', 'b-info'], ['feature', 'Feature', 'b-acc']];
function FilterMenu({ icon, label, k, options, f }) {
  const ref = useRef(null);
  const sel = f[k];
  const chosen = options.filter((o) => sel.includes(o.value));
  const items = () => {
    const cur = BF()[k]; const out = []; let sec = null;
    options.forEach((o) => {
      if (o.section && o.section !== sec) { sec = o.section; out.push({ header: sec }); }
      out.push({ label: o.label, multi: true, keep: true, on: cur.includes(o.value), dot: o.dot, tile: o.tile, badge: o.badge, onSelect: () => { const c = BF()[k]; U.bf = Object.assign({}, BF(), { [k]: c.includes(o.value) ? c.filter((x) => x !== o.value) : c.concat(o.value) }); } });
    });
    return out;
  };
  const openIt = () => openMenu(ref.current, items, { width: 250, footer: () => ({ count: BF()[k].length, clear: () => { U.bf = Object.assign({}, BF(), { [k]: [] }); } }) });
  return html`<button type="button" ref=${ref} class=${'fbtn' + (sel.length ? ' on' : '')} aria-haspopup="menu" aria-expanded=${U.menu && U.menu.anchorKey === k ? 'true' : 'false'} aria-label=${label} onClick=${openIt}>
    <${Ic} n=${icon} s="s" />${sel.length ? label + ':' : label}
    ${chosen.slice(0, 2).map((o) => (o.badge !== undefined ? html`<span class=${'badge ' + o.badge} style="height:20px">${o.label}</span>` : html`<span class="fchip">${o.tile || html`<span class=${'dot ' + (o.dot || '')}></span>`}<span class="ellipsis">${o.label}</span></span>`))}
    ${sel.length > 2 ? html`<span class="fmore">+${sel.length - 2}</span>` : null}
    <${Ic} n="down" s="s" cls="muted" />
  </button>`;
}
function FilterBar({ f, setF, single }) {
  const active = f.tags.length + f.owners.length + f.cats.length + f.pri.length + f.types.length + (f.q.trim() ? 1 : 0);
  const mini = (cls, txt) => html`<span class=${'pt s ' + cls} style="width:16px;height:16px;font-size:8px;border-radius:5px">${txt}</span>`;
  const ownerOpts = [...projects().map((p) => ({ value: 'p:' + p.id, label: p.name, section: 'Progetti', tile: mini('pc-' + p.color, letter(p.name)) })), ...S.areas.map((a) => ({ value: 'a:' + a.id, label: a.name, section: 'Aree', tile: mini('pc-' + a.color, letter(a.name)) }))];
  const cols = single ? colsFor(single) : S.baseCols;
  const seen = new Set();
  const statusOpts = cols.filter((c) => !seen.has(c.cat) && seen.add(c.cat)).map((c) => ({ value: c.cat, label: single ? c.name : CAT_LABEL[c.cat], dot: c.color ? 'd-' + c.color : CAT_DOT[c.cat] }));
  const menus = html`
    <${FilterMenu} icon="tag" label="Tag" k="tags" f=${f} options=${S.tags.map((t) => ({ value: t.id, label: t.name, dot: 'd-' + t.color }))} />
    <${FilterMenu} icon="folder" label="Ambito" k="owners" f=${f} options=${ownerOpts} />
    <${FilterMenu} icon="flag" label="Priorità" k="pri" f=${f} options=${PRI_OPTS.map(([v, l, b]) => ({ value: v, label: l, badge: b }))} />
    <${FilterMenu} icon="spark" label="Tipo" k="types" f=${f} options=${TYPE_OPTS.map(([v, l, b]) => ({ value: v, label: l, badge: b }))} />
    <${FilterMenu} icon="board" label="Stato" k="cats" f=${f} options=${statusOpts} />`;
  const search = html`<label class="fsearch"><${Ic} n="filter" s="s" /><input placeholder="Cerca task…" aria-label="Cerca task" value=${f.q} onInput=${(e) => setF({ q: e.target.value })} />${f.q ? html`<button type="button" class="ibtn q" style="width:26px;height:26px" aria-label="Svuota la ricerca" onClick=${() => setF({ q: '' })}><${Ic} n="x" s="s" /></button>` : null}</label>`;
  const clear = active ? html`<button type="button" class="fbtn" onClick=${() => setF({ tags: [], owners: [], cats: [], pri: [], types: [], q: '' })}><${Ic} n="x" s="s" />Azzera filtri</button>` : null;
  if (isPhone()) return html`<div class="fbar glass" role="search" aria-label="Filtri attivi">${search}<div class="fscroll">${menus}${clear}</div></div>`;
  return html`<div class="fbar glass" role="search" aria-label="Filtri attivi">${search}<span class="fdiv"></span><div class="fscroll grow">${menus}</div>${clear}</div>`;
}

export function Board() {
  const f = BF();
  const setF = (p) => { U.bf = Object.assign({}, f, p); emit(); };
  const list = filtered(f);
  const single = f.owners.length === 1 ? f.owners[0].split(':') : null;
  const flatCols = single ? colsFor(single) : S.baseCols;
  const title = single ? ownerName(single) : S.boardName;
  const ownerItems = [{ header: 'Progetti' }, ...projects().map((p) => ({ label: p.name, tile: html`<${PT} p=${p} s="s" style="width:18px;height:18px;font-size:9px;border-radius:5px" />`, multi: true, on: f.owners.includes('p:' + p.id), onSelect: () => setF({ owners: f.owners.includes('p:' + p.id) ? f.owners.filter((x) => x !== 'p:' + p.id) : f.owners.concat('p:' + p.id) }) })),
    { header: 'Aree' }, ...S.areas.map((a) => ({ label: a.name, dot: 'd-' + a.color, multi: true, on: f.owners.includes('a:' + a.id), onSelect: () => setF({ owners: f.owners.includes('a:' + a.id) ? f.owners.filter((x) => x !== 'a:' + a.id) : f.owners.concat('a:' + a.id) }) }))];
  const filterBar = html`<${FilterBar} f=${f} setF=${setF} single=${single} />`;
  if (isPhone()) {
    const cat = f.cat;
    const inCat = list.filter((t) => t.cat === cat);
    const groups = f.lanes ? [...new Set(inCat.map((t) => okey(t.owner)))].map((k) => [k, inCat.filter((t) => okey(t.owner) === k)]) : [['all', inCat]];
    return html`<${Screen} tabRoot=${true} title=${title} right=${html`<${IB} icon="settings" label="Impostazioni della board" lg=${true} q=${false} onClick=${() => go('board-impostazioni')} /><${IB} icon="mic" label="Nuovo task a voce" lg=${true} q=${false} onClick=${() => open('voice', {})} /><button type="button" class="ibtn lg" style="background:var(--accent);color:#fff;border-color:transparent" aria-label="Nuovo task" onClick=${() => open('task', { draft: newTaskDraft({ cat }) })}><${Ic} n="plus" /></button>`}>
      <div class="hscroll"><div class="seg">${CATEGORIES.map(([c, l]) => html`<button type="button" class=${cat === c ? 'on' : ''} onClick=${() => setF({ cat: c })}>${l} <span class="mono muted">${list.filter((t) => t.cat === c).length}</span></button>`)}</div></div>
      ${U.boardSearch || f.q ? html`<div class="row" style="gap:8px"><label class="searchbox grow" style="cursor:text;height:40px;border-radius:12px"><${Ic} n="search" s="s" /><input class="grow" style="border:0;background:transparent;font:inherit;color:var(--text);outline:none;min-width:0" placeholder="Cerca task…" aria-label="Cerca task" value=${f.q} onInput=${(e) => setF({ q: e.target.value })} ref=${(el) => { if (el && U.boardSearch === 'focus') { U.boardSearch = true; setTimeout(() => el.focus(), 30); } }} /></label><${IB} icon="x" label="Chiudi la ricerca" q=${false} onClick=${() => { U.boardSearch = false; setF({ q: '' }); }} /></div>`
        : html`<div class="row" style="gap:6px"><${IB} icon="search" label="Cerca task" q=${false} onClick=${() => { U.boardSearch = 'focus'; emit(); }} /><div class="hscroll grow pfilters" style="gap:6px;margin:0;padding:0 18px 0 0">
        <${Dropdown} icon="tag" label=${f.tags.length ? f.tags.map((t) => tagOf(t).name).join(', ') : 'Tag'} items=${() => S.tags.map((t) => ({ label: t.name, dot: 'd-' + t.color, multi: true, keep: true, on: BF().tags.includes(t.id), onSelect: () => { const c = BF().tags; U.bf = Object.assign({}, BF(), { tags: c.includes(t.id) ? c.filter((x) => x !== t.id) : c.concat(t.id) }); } }))} />
        <${Dropdown} icon="folder" label=${f.owners.length ? (f.owners.length === 1 ? ownerName(f.owners[0].split(':')) : f.owners.length + ' selezionati') : 'Ambito'} items=${() => [{ header: 'Progetti' }, ...projects().map((p) => ({ label: p.name, dot: 'd-' + p.color, multi: true, keep: true, on: BF().owners.includes('p:' + p.id), onSelect: () => { const c = BF().owners; const k = 'p:' + p.id; U.bf = Object.assign({}, BF(), { owners: c.includes(k) ? c.filter((x) => x !== k) : c.concat(k) }); } })), { header: 'Aree' }, ...S.areas.map((a) => ({ label: a.name, dot: 'd-' + a.color, multi: true, keep: true, on: BF().owners.includes('a:' + a.id), onSelect: () => { const c = BF().owners; const k = 'a:' + a.id; U.bf = Object.assign({}, BF(), { owners: c.includes(k) ? c.filter((x) => x !== k) : c.concat(k) }); } }))]} />
        ${f.tags.length + f.owners.length + f.pri.length + f.types.length ? html`<${Btn} size="sm" kind="q" icon="x" onClick=${() => setF({ tags: [], owners: [], pri: [], types: [], cats: [] })}>Azzera filtri</${Btn}>` : null}
        <button type="button" class=${'chip' + (f.lanes ? ' on' : '')} style="flex:none" aria-pressed=${f.lanes} onClick=${() => setF({ lanes: !f.lanes })}><${Ic} n="layers" s="s" />Per progetto</button></div></div>`}
      
      ${!inCat.length ? html`<div class="card"><${Empty} icon="board" title=${'Nessun task in ' + CAT_LABEL[cat]} action=${html`<${Btn} icon="plus" onClick=${() => open('task', { draft: newTaskDraft({ cat }) })}>Nuovo task</${Btn}>`} /></div>` : null}
      ${groups.map(([k, ts]) => html`${f.lanes ? html`<div class="row" style="padding:4px 4px 0"><${OwnerTile} owner=${k.split(':')} /><span class="b grow">${ownerName(k.split(':'))}</span><span class="muted sm">${ts.length}</span></div>` : null}
        <div class="col stagger" style="gap:10px">${ts.map((t) => html`<div class="kcard" style="cursor:default;padding:14px;border-radius:18px" key=${t.id}>
          <button type="button" class="col" style="appearance:none;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;padding:0;gap:8px" onClick=${() => open('task', { id: t.id })}><div class="row" style="gap:6px"><${OwnerTile} owner=${t.owner} /><span class="muted sm grow">${ownerName(t.owner)}</span><span class=${'badge ' + ({ high: 'b-fail', medium: 'b-warn', low: '' })[t.prio]}>${({ high: 'Alta', medium: 'Media', low: 'Bassa' })[t.prio]}</span></div><span class="md" style="line-height:1.35">${t.title}</span></button>
          <div class="row" style="gap:6px"><span class="badge">${t.type === 'fix' ? 'Fix' : 'Feature'}</span>${t.checklist.length ? html`<span class="muted sm">${t.checklist.filter((c) => c[1]).length}/${t.checklist.length}</span>` : null}<span class="grow"></span><button type="button" class="btn btn-sm" style="height:36px" aria-haspopup="menu" onClick=${(e) => moveMenu(e.currentTarget, t)}><${Ic} n="right" s="s" />Sposta</button></div>
        </div>`)}</div>`)}
    </${Screen}>`;
  }
  const fitRef = useBoardFit();
  const lanes = f.lanes ? owners().filter((o) => !f.owners.length || f.owners.includes(okey(o))) : null;
  return html`<${Screen} title=${title} sub=${list.length + ' task · ' + (f.tags.length ? f.tags.map((t) => tagOf(t).name).join(', ') : 'tutti i tag')}
    actions=${html`<${Seg} value=${f.lanes ? 'lanes' : 'flat'} onChange=${(v) => setF({ lanes: v === 'lanes' })} options=${[['flat', 'Tutti insieme'], ['lanes', 'Per progetto']]} />
      <${IB} icon="settings" label="Impostazioni della board" q=${false} onClick=${() => go(single ? 'board-impostazioni-' + (single[0] === 'p' ? 'p-' : 'a-') + single[1] : 'board-impostazioni')} />
      <${Btn} icon="mic" onClick=${() => open('voice', {})}>Detta</${Btn}><${Btn} kind="p" icon="plus" onClick=${() => open('task', { draft: newTaskDraft(single ? { owner: single } : {}) })}>Nuovo task</${Btn}>`}>
    ${filterBar}
    <div class="boardroot" ref=${fitRef}>${!lanes ? html`<div class="kanban kfit">${flatCols.filter((c) => !f.cats.length || f.cats.includes(c.cat)).map((c) => html`<${Column} col=${c} f=${f} setF=${setF} fill=${true} ownerHint=${single} key=${c.id} tasks=${list.filter((t) => (single ? taskCol(t).id === c.id : t.cat === c.cat))} />`)}</div>`
      : html`<div class="col" style="gap:16px">${lanes.map((o) => { const ts = list.filter((t) => okey(t.owner) === okey(o)); const cols = colsFor(o); const own = o[0] === 'p' ? !!S.ownCols[o[1]] : !!S.ownCols['area:' + o[1]]; return html`<div class="card" style="padding:12px" key=${okey(o)}>
          <div class="row" style="padding:2px 6px 10px;gap:10px"><${OwnerTile} owner=${o} /><span class="md">${ownerName(o)}</span>${o[0] === 'a' ? html`<${Badge}>Area</${Badge}>` : null}${own ? html`<${Badge} c="b-acc">Colonne proprie</${Badge}>` : null}<span class="muted sm">${ts.length} task</span><span class="grow"></span><${Btn} size="sm" kind="q" onClick=${() => go('board-impostazioni-' + (o[0] === 'p' ? 'p-' : 'a-') + o[1])}>Colonne</${Btn}></div>
          <div class="kanban">${cols.filter((c) => !f.cats.length || f.cats.includes(c.cat)).map((c) => html`<${Column} col=${c} f=${f} setF=${setF} ownerHint=${o} key=${c.id} tasks=${ts.filter((t) => taskCol(t).id === c.id)} />`)}</div></div>`; })}</div>`}</div>
  </${Screen}>`;
}

// ---------- impostazioni della board ----------
function targetInfo(key) {
  if (!key || key === 'base') return { kind: 'base', cols: S.baseCols, own: true };
  const [k, id] = [key.slice(0, 1), key.slice(2)];
  if (k === 'p') { const p = P(id); return { kind: 'project', id, name: p ? p.name : '?', owner: ['p', id], own: !!S.ownCols[id], cols: S.ownCols[id] || S.baseCols, store: id }; }
  const a = area(id); return { kind: 'area', id, name: a ? a.name : '?', owner: ['a', id], area: a, own: !!S.ownCols['area:' + id], cols: S.ownCols['area:' + id] || S.baseCols, store: 'area:' + id };
}

function ColumnsEditor({ ti }) {
  const [sel, setSel] = useState(0);
  const [name, setName] = useState('');
  const locked = !ti.own;
  const cols = ti.cols;
  const cnt = (c) => S.tasks.filter((t) => (ti.kind === 'base' ? !S.ownCols[t.owner[0] === 'p' ? t.owner[1] : 'area:' + t.owner[1]] && t.cat === c.cat && (!t.col || !t.col.startsWith('s')) : t.owner[0] === ti.owner[0] && t.owner[1] === ti.owner[1] && taskCol(t).id === c.id)).length;
  const saved = () => toast('Salvato', { ms: 1200 });
  const mv = (i, d) => update(() => { const j = i + d; if (j < 0 || j >= cols.length) return; [cols[i], cols[j]] = [cols[j], cols[i]]; setSel(j); });
  const c = cols[Math.min(sel, cols.length - 1)];
  return html`<div class="col" style="gap:14px">
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Colonne</span><span class="muted sm">${locked ? 'Così le vedrai in board. Per modificarle crea una copia per questa board.' : 'Così le vedrai in board. Tocca una colonna per modificarla, usa le frecce per spostarla.'}</span></div>
    <div class="colstrip">${cols.map((x, i) => html`<button type="button" class=${'colchip' + (i === sel && !locked ? ' on' : '')} draggable=${locked ? 'false' : 'true'} onDragStart=${() => { U.dragCol = i; }} onDragOver=${(e) => e.preventDefault()} onDrop=${() => { const from = U.dragCol; if (from == null || from === i) return; update(() => { const [m] = cols.splice(from, 1); cols.splice(i, 0, m); }); setSel(i); saved(); }} onClick=${() => !locked && setSel(i)} disabled=${locked}><div class="row" style="gap:6px"><${ColDot} col=${x} /><span class="b ellipsis">${x.name}</span></div><span class="muted xs">${CAT_LABEL[x.cat]} · ${cnt(x)} task</span></button>`)}</div>
    ${locked || !c ? null : html`<div class="card pad col" style="gap:12px">
      <div class="row wrap between" style="gap:8px"><span class="muted sm">${cnt(c)} task · posizione ${sel + 1} di ${cols.length}</span><div class="row" style="gap:6px"><button type="button" class="kbtn" aria-label="Sposta a sinistra" onClick=${() => { mv(sel, -1); saved(); }}><${Ic} n="left" s="s" /></button><button type="button" class="kbtn" aria-label="Sposta a destra" onClick=${() => { mv(sel, 1); saved(); }}><${Ic} n="right" s="s" /></button></div></div>
      <${Field} id="col-name" label="Nome della colonna"><input id="col-name" class="field" value=${c.name} onChange=${(e) => { update(() => { c.name = e.target.value || c.name; }); saved(); }} /></${Field}>
      <div class="col" style="gap:6px"><span class="label" style="margin:0">Significato</span><div class="row wrap" style="gap:6px">${CATEGORIES.map(([k, l]) => html`<button type="button" class=${'chip' + (c.cat === k ? ' on' : '')} onClick=${() => { update(() => { c.cat = k; }); saved(); }}><span class=${'dot ' + CAT_DOT[k]}></span>${l}</button>`)}</div><span class="muted sm">«Fatto» e «Rilasciato» rendono completati i task.</span></div>
      <div class="col" style="gap:6px"><span class="label" style="margin:0">Colore</span><${ColorPick} value=${c.color} auto="Automatico (dal significato)" label=${'Colore di ' + c.name} onChange=${(v) => { update(() => { c.color = v; }); saved(); }} /></div>
      <div class="row"><span class="grow"></span><${Btn} kind="d" icon="trash" onClick=${() => { if (cols.length === 1) { toast('Una board deve avere almeno una colonna.', { kind: 'fail' }); return; } open('deleteColumn', { store: ti.store || 'base', index: sel, count: cnt(c) }); setSel(0); }}>Elimina la colonna</${Btn}></div>
    </div>`}
    ${locked ? null : html`<form class="row wrap" style="gap:8px" onSubmit=${(e) => { e.preventDefault(); if (!name.trim()) return; update(() => cols.push({ id: 'n' + Date.now(), name: name.trim(), cat: 'in_progress', color: '' })); setSel(cols.length - 1); setName(''); toast('Colonna aggiunta'); }}><input class="field grow" style="min-width:180px;flex:1" placeholder="Es. QA, Staging" aria-label="Nuova colonna" value=${name} onInput=${(e) => setName(e.target.value)} /><button type="submit" class="btn" disabled=${!name.trim()}><${Ic} n="plus" s="s" />Aggiungi colonna</button></form>`}
    <p class="muted sm" style="line-height:1.5">Il significato dice a Orbital cosa rappresenta la colonna. Nella vista «Tutti i progetti» le colonne con lo stesso significato vengono unite.</p>
  </div>`;
}

export function BoardSettings({ rt }) {
  const key = rt.target || (isPhone() ? null : 'base');
  const nav = html`<div class="col" style="gap:14px">
    <div class="card list gi"><button type="button" class=${'item' + (key === 'base' ? ' sel' : '')} onClick=${() => go('board-impostazioni-base')}><${Ic} n="layers" cls="acc" /><div class="col grow"><span class="b">Colonne di base</span><span class="muted sm">Valgono per ${projects().filter((p) => !S.ownCols[p.id]).length} progetti su ${projects().length}</span></div><${Badge} c="b-acc">Modello</${Badge}></button></div>
    <span class="eyebrow" style="padding:0 6px">Progetti</span>
    <div class="card list gi">${projects().map((p) => html`<button type="button" class=${'item tight' + (key === 'p-' + p.id ? ' sel' : '')} onClick=${() => go('board-impostazioni-p-' + p.id)}><${PT} p=${p} s="s" /><div class="col grow"><span class="b">${p.name}</span><span class="muted xs">${S.ownCols[p.id] ? 'Colonne proprie' : 'Usa le colonne di base'}</span></div><${Badge} c=${S.ownCols[p.id] ? 'b-acc' : ''}>${S.ownCols[p.id] ? 'Proprie' : 'Eredita'}</${Badge}></button>`)}</div>
    <div class="row between" style="padding:0 6px"><span class="eyebrow">Aree · senza progetto</span><${Btn} size="sm" kind="q" icon="plus" cls="acc" onClick=${() => open('newArea', {})}>Nuova area</${Btn}></div>
    <div class="card list gi">${S.areas.map((a) => html`<button type="button" class=${'item tight' + (key === 'a-' + a.id ? ' sel' : '')} onClick=${() => go('board-impostazioni-a-' + a.id)}><span class=${'pt s pc-' + a.color}>${letter(a.name)}</span><div class="col grow"><span class="b">${a.name}</span><span class="muted xs">${a.generic ? 'Board generica, sempre presente' : S.ownCols['area:' + a.id] ? 'Colonne proprie' : 'Usa le colonne di base'}</span></div><${Badge}>${a.generic ? 'Generica' : S.ownCols['area:' + a.id] ? 'Proprie' : 'Eredita'}</${Badge}></button>`)}</div>
  </div>`;
  if (isPhone() && !key) return html`<${Screen} title="Impostazioni della board" sub="Le modifiche si salvano subito." backTo="board" backLabel="Board">${nav}</${Screen}>`;
  const ti = targetInfo(key);
  const editor = html`<div class="col secin" style="gap:16px" key=${key}>
    ${ti.kind === 'base' ? html`<div class="card pad-l col" style="gap:14px"><div class="row" style="gap:10px"><${Ic} n="layers" cls="acc" /><div class="col"><h2 class="lg">Colonne di base</h2><span class="muted sm">Modello · valgono per tutti i progetti senza colonne proprie</span></div></div>
      <div class="banner" style="background:var(--info-bg);color:var(--info-fg)"><${Ic} n="alert" s="s" />Oggi ${projects().filter((p) => !S.ownCols[p.id]).length} progetti su ${projects().length} le usano così come sono. Se le cambi, cambiano per tutti loro.</div>
      <${Field} id="board-name" label="Nome della board" hint="È il titolo della pagina Board quando non filtri nessun progetto."><input id="board-name" class="field" value=${S.boardName} onChange=${(e) => { update((s) => { s.boardName = e.target.value || 'Board'; }); toast('Salvato', { ms: 1200 }); }} /></${Field}>
      <${ColumnsEditor} ti=${ti} /></div>` : null}
    ${ti.kind !== 'base' ? html`<div class="card pad-l col" style="gap:14px">
      <div class="row" style="gap:10px">${ti.kind === 'project' ? html`<${PT} p=${P(ti.id)} />` : html`<span class=${'pt pc-' + ti.area.color}>${letter(ti.name)}</span>`}<div class="col grow"><h2 class="lg">${ti.name}</h2><span class="muted sm">${ti.kind === 'project' ? (ti.own ? 'Progetto · colonne proprie' : 'Progetto · usa le colonne di base') : ti.area.generic ? 'Area generica · per idee e attività senza progetto' : ti.own ? 'Area · colonne proprie' : 'Area · usa le colonne di base'}</span></div></div>
      ${ti.kind === 'area' ? html`<div class="banner" style="background:var(--soft)">${ti.area.generic ? 'La board delle idee: per tutto quello che non appartiene a un progetto. Non si può eliminare: i task senza progetto finiscono qui.' : ti.name + " è un'area: non ha un repository GitHub. Contiene solo task."}</div>
        <${Field} id="area-name" label="Nome dell'area" hint="È il nome dell'area nella board e nei menu."><input id="area-name" class="field" value=${ti.area.name} onChange=${(e) => { update(() => { ti.area.name = e.target.value || ti.area.name; }); toast('Salvato', { ms: 1200 }); }} /></${Field}>
        <div class="col" style="gap:6px"><span class="label" style="margin:0">Colore</span><${ColorPick} value=${ti.area.color} label=${'Colore di ' + ti.name} onChange=${(v) => { update(() => { ti.area.color = v || 'teal'; }); }} /><span class="muted sm">Il colore compare nella fila dell'area e sulle schede dei suoi task.</span></div>` : null}
      ${ti.own ? html`<div class="banner" style="background:var(--accent-soft);color:var(--accent-text)"><span class="grow">Le modifiche alle colonne di base non cambiano ${ti.kind === 'project' ? 'questo progetto' : "quest'area"}.</span><${Btn} size="sm" onClick=${() => confirmDialog({ title: 'Tornare alle colonne di base?', body: 'Le colonne proprie di ' + ti.name + ' vengono eliminate e i suoi task passano nella colonna di base con lo stesso significato.', okLabel: 'Ripristina', onOk: () => { update((s) => { delete s.ownCols[ti.store]; s.tasks.forEach((t) => { if (t.owner[0] === ti.owner[0] && t.owner[1] === ti.owner[1]) t.col = null; }); }); toast('Colonne di base ripristinate'); } })}>Ripristina le colonne di base</${Btn}></div>`
        : html`<div class="banner" style="background:var(--soft)"><span class="grow">Per cambiarle solo qui crea una copia: le altre board non cambiano.</span><${Btn} size="sm" kind="p" onClick=${() => { update((s) => { s.ownCols[ti.store] = s.baseCols.map((c) => Object.assign({}, c, { id: c.id + '-' + ti.id })); s.tasks.forEach((t) => { if (t.owner[0] === ti.owner[0] && t.owner[1] === ti.owner[1]) t.col = null; }); }); toast('Colonne proprie create'); }}>${ti.kind === 'project' ? 'Personalizza per questo progetto' : 'Colonne proprie'}</${Btn}></div>`}
      <${ColumnsEditor} ti=${targetInfo(key)} />
      ${ti.kind === 'area' && !ti.area.generic ? html`<div class="row"><span class="grow muted sm">Elimina anche i suoi task e le sue colonne. Non si può annullare.</span><${Btn} kind="d" icon="trash" onClick=${() => { const n = S.tasks.filter((t) => t.owner[0] === 'a' && t.owner[1] === ti.id).length; confirmDialog({ title: 'Eliminare ' + ti.name + '?', body: 'Verranno eliminati anche i suoi ' + n + ' task, con checklist e allegati. Non si può annullare.', okLabel: "Elimina l'area", danger: true, onOk: () => { update((s) => { s.areas = s.areas.filter((a) => a.id !== ti.id); s.tasks = s.tasks.filter((t) => !(t.owner[0] === 'a' && t.owner[1] === ti.id)); delete s.ownCols[ti.store]; }); go('board-impostazioni'); toast('Area eliminata'); } }); }}>Elimina l'area</${Btn}></div>` : null}
    </div>` : null}
  </div>`;
  if (isPhone()) return html`<${Screen} title=${ti.kind === 'base' ? 'Colonne di base' : ti.name} sub="Le modifiche si salvano subito." backTo="board-impostazioni" backLabel="Board">${editor}</${Screen}>`;
  return html`<${Screen} title="Impostazioni della board" sub="Le modifiche si salvano subito. Scegli a sinistra cosa modificare." actions=${html`<${Btn} icon="left" onClick=${() => go('board')}>Torna alla board</${Btn}>`}><div class="set" style="grid-template-columns:300px minmax(0,1fr)">${nav}${editor}</div></${Screen}>`;
}

// ---------- finestre ----------
function NewAreaDlg() {
  const [name, setName] = useState(''); const [color, setColor] = useState('teal');
  return html`<${Modal} title="Nuova area" icon="folder" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" disabled=${!name.trim()} onClick=${() => { const id = 'a' + Date.now(); update((s) => s.areas.push({ id, name: name.trim(), color, generic: false })); close(); go('board-impostazioni-a-' + id); toast('Area creata'); }}>Crea area</${Btn}>`}>
    <p class="t2 sm">Un'area contiene solo task, senza repository GitHub: utile per VPS, cose personali, idee.</p>
    <${Field} id="na-name" label="Nome"><input id="na-name" class="field" placeholder="VPS, Generale, Personale…" value=${name} onInput=${(e) => setName(e.target.value)} /></${Field}>
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Colore</span><${ColorPick} value=${color} label="Colore dell'area" onChange=${(v) => setColor(v || 'teal')} /></div>
  </${Modal}>`;
}
function DeleteColumnDlg({ store, index, count }) {
  const cols = store === 'base' ? S.baseCols : S.ownCols[store];
  const c = cols[index];
  const others = cols.filter((_, i) => i !== index);
  const [to, setTo] = useState(others[0] ? others[0].id : null);
  return html`<${Modal} title=${'Eliminare la colonna «' + c.name + '»?'} icon="trash" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" cls="btn-danger" onClick=${() => { const target = others.find((o) => o.id === to); update((s) => { s.tasks.forEach((t) => { if (taskCol(t).id === c.id) { t.col = target.id; t.cat = target.cat; } }); cols.splice(index, 1); }); close(); toast(count ? count + ' task spostati in ' + target.name + ', colonna eliminata' : 'Colonna eliminata'); }}>${count ? 'Sposta ed elimina' : 'Elimina colonna'}</${Btn}>`}>
    ${count ? html`<p class="t2">«${c.name}» ha ${count} task: spostali in</p><div class="card list gi">${others.map((o) => html`<button type="button" class="item tight" onClick=${() => setTo(o.id)}><span class=${'check round' + (to === o.id ? ' on' : '')}>${to === o.id ? html`<${Ic} n="check" s="s" />` : null}</span><${ColDot} col=${o} /><span class="grow">${o.name}</span></button>`)}</div><p class="muted sm">La colonna sparisce da ${store === 'base' ? 'tutti i progetti che usano le colonne di base' : 'questa board'}.</p>` : html`<p class="t2">«${c.name}» è vuota: si elimina subito.</p>`}
  </${Modal}>`;
}

export const BOARD_DLGS = { newArea: NewAreaDlg, deleteColumn: DeleteColumnDlg };
