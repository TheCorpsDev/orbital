// Finestra del task, dettatura e applicazione delle modifiche al gruppo.
import { html, useState, useEffect, useRef } from './lib.js?v=70';
import { S, U, update, emit, go, open, close, toast, P, area, projects, colsFor, taskCol, ownerName, saveTask, deleteTask, newTaskDraft, confirmDialog, PRIO, CAT_LABEL, CAT_DOT, T, letter } from './store.js?v=70';
import { Ic, PT, OwnerTile, Btn, IB, Badge, Seg, Check, Modal, Field, Dropdown, ColDot, Switch, Sortable } from './ui.js?v=70';
import { isPhone } from './screen.js?v=70';

const clone = (t) => JSON.parse(JSON.stringify(t));
const MAX_MB = 20;

function OwnerPicker({ d, set, isNew }) {
  const items = [{ header: 'Progetti' }, ...projects().map((p) => ({ label: p.name, tile: html`<${PT} p=${p} s="s" style="width:18px;height:18px;font-size:9px;border-radius:5px" />`, hint: 'Progetto GitHub', on: d.owner && d.owner[0] === 'p' && d.owner[1] === p.id, onSelect: () => set({ owner: ['p', p.id], col: null, link: null }) })),
    { header: 'Aree · senza repository' }, ...S.areas.map((a) => ({ label: a.name, dot: 'd-' + a.color, hint: 'Area · senza repository', on: d.owner && d.owner[0] === 'a' && d.owner[1] === a.id, onSelect: () => set({ owner: ['a', a.id], col: null, link: null }) }))];
  const toggleMany = (id) => set({ owners: d.owners.some((o) => o[1] === id) ? d.owners.filter((o) => o[1] !== id) : d.owners.concat([['p', id]]) });
  return html`<div class="col" style="gap:8px">
    <span class="label" style="margin:0">Progetto o area</span>
    ${isNew ? html`<${Seg} full=${true} value=${d.many ? 'many' : 'one'} onChange=${(v) => set({ many: v === 'many', owners: v === 'many' && d.owner && d.owner[0] === 'p' ? [d.owner] : [] })} options=${[['one', 'Uno'], ['many', 'Più progetti']]} />` : null}
    ${d.many ? html`<div class="card list gi">${projects().map((p) => html`<button type="button" class="item tight" onClick=${() => toggleMany(p.id)}><${Check} on=${d.owners.some((o) => o[1] === p.id)} label=${p.name} onChange=${() => toggleMany(p.id)} /><${PT} p=${p} s="s" /><span class="grow">${p.name}</span></button>`)}</div>
      <div class="row" style="gap:6px"><${Btn} size="sm" kind="q" onClick=${() => set({ owners: projects().map((p) => ['p', p.id]) })}>Tutti i progetti</${Btn}></div>
      ${d.owners.length > 1 ? html`<div class="banner" style="background:var(--accent-soft);color:var(--accent-text);flex-direction:column;align-items:flex-start;gap:4px"><b>Verranno creati ${d.owners.length} task, uno per progetto</b><span class="sm" style="font-weight:500">Ognuno ha il suo stato sulla board del suo progetto. Restano collegati in un gruppo, così vedi a che punto sei su tutti.</span></div>` : html`<span class=${'sm ' + (d.owners.length < 2 && d.tried ? 'c-fail' : 'muted')}>Scegli almeno due progetti</span>`}`
      : html`<${Dropdown} chip=${false} cls="btn-w" label=${html`<span class="row grow" style="gap:8px">${d.owner ? html`<${OwnerTile} owner=${d.owner} />` : null}<span class="grow" style="text-align:left">${d.owner ? ownerName(d.owner) : 'Scegli un progetto o un\'area'}</span>${d.owner && d.owner[0] === 'a' ? html`<span class="badge">Area</span>` : null}</span>`} items=${items} width=${300} />`}
  </div>`;
}

function Checklist({ d, set }) {
  const [txt, setTxt] = useState(''); const [edit, setEdit] = useState(-1); const [drag, setDrag] = useState(-1);
  const items = d.checklist;
  const done = items.filter((c) => c[1]).length;
  const upd = (fn) => { const c = items.map((x) => x.slice()); fn(c); set({ checklist: c }); };
  return html`<div class="col" style="gap:8px">
    <div class="row between"><span class="label" style="margin:0">Checklist</span>${items.length ? html`<span class="muted sm mono">${done}/${items.length}</span>` : null}</div>
    ${items.length ? html`<div class="prog" style="flex:none"><i style=${'width:' + Math.round((done / items.length) * 100) + '%;background:' + (done === items.length ? 'var(--ok)' : 'var(--accent)')}></i></div>` : null}
    <${Sortable} items=${items.map((x, i) => [x, i])} keyOf=${(x) => x[0][0]} onMove=${(from, to) => upd((c) => { const [m] = c.splice(from, 1); c.splice(to, 0, m); })} render=${([[t, on]], i, handle) => html`<div class="row" style="gap:8px;min-height:40px">
      <button type="button" ...${handle} aria-label=${'Sposta la voce ' + t}><${Ic} n="grip" s="s" /></button>
      <${Check} on=${on} label=${t} onChange=${(v) => upd((c) => { c[i][1] = v; })} />
      ${edit === i ? html`<input class="field grow" style="height:34px" value=${t} aria-label="Modifica la voce" onKeyDown=${(e) => { if (e.key === 'Enter') { upd((c) => { c[i][0] = e.target.value || t; }); setEdit(-1); } if (e.key === 'Escape') setEdit(-1); }} onBlur=${(e) => { upd((c) => { c[i][0] = e.target.value || t; }); setEdit(-1); }} ref=${(el) => el && el.focus()} />`
        : html`<button type="button" class=${'grow ' + (on ? 'muted' : '')} style=${'appearance:none;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:text;padding:4px 0;' + (on ? 'text-decoration:line-through' : '')} onClick=${() => setEdit(i)} aria-label=${'Modifica la voce ' + t}>${t}</button>`}
      <button type="button" class="ibtn q" style="width:30px;height:30px" aria-label=${'Rimuovi ' + t} onClick=${() => upd((c) => { c.splice(i, 1); })}><${Ic} n="x" s="s" /></button>
    </div>`} />
    <form class="row" style="gap:8px" onSubmit=${(e) => { e.preventDefault(); if (!txt.trim()) return; upd((c) => c.push([txt.trim(), false])); setTxt(''); }}><${Ic} n="plus" s="s" cls="muted" /><input class="field grow" style="height:36px" placeholder="Aggiungi una voce" aria-label="Nuova voce" value=${txt} onInput=${(e) => setTxt(e.target.value)} /></form>
  </div>`;
}

// contenuto degli allegati: in memoria per la sessione, salvato nel browser se è piccolo
const IMG = /\.(png|jpe?g|gif|webp|svg|avif)$/i;
const TXT = /\.(txt|log|md|csv|json|ya?ml|xml|ini|env|sh|php|js|ts|css|html)$/i;
export function fileData(key) {
  if (!key) return null;
  if (U.fileMem && U.fileMem[key]) return U.fileMem[key];
  return (S.fileStore && S.fileStore[key]) || null;
}
const sizeOf = (n) => (n > 1024 * 1024 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

function Attachments({ d, set }) {
  const ref = useRef(null); const [over, setOver] = useState(false); const [up, setUp] = useState(0);
  const add = (files) => {
    const list = Array.from(files || []).filter((f) => {
      if (f.size > MAX_MB * 1024 * 1024) { toast(f.name + ' supera i 20 MB', { kind: 'fail' }); return false; }
      return true;
    });
    if (d.files.length + list.length > 20) { toast('Puoi allegare al massimo 20 file', { kind: 'fail' }); return; }
    if (!list.length) return;
    setUp(list.length);
    Promise.all(list.map((f) => new Promise((res) => {
      const key = 'f' + Date.now() + Math.random().toString(36).slice(2, 7);
      const done = (data) => { U.fileMem = U.fileMem || {}; U.fileMem[key] = data; if (data.small) { S.fileStore = S.fileStore || {}; S.fileStore[key] = data; } res([f.name, sizeOf(f.size), key]); };
      const rd = new FileReader();
      if (IMG.test(f.name) || (f.type || '').startsWith('image/')) { rd.onload = () => done({ kind: 'image', url: rd.result, small: f.size < 350 * 1024 }); rd.onerror = () => done({ kind: 'file' }); rd.readAsDataURL(f); }
      else if (TXT.test(f.name) || (f.type || '').startsWith('text/')) { rd.onload = () => done({ kind: 'text', text: String(rd.result).slice(0, 6000), small: true }); rd.onerror = () => done({ kind: 'file' }); rd.readAsText(f); }
      else done({ kind: (f.type || '').includes('pdf') || /\.pdf$/i.test(f.name) ? 'pdf' : 'file', small: true });
    }))).then((items) => { setUp(0); set({ files: d.files.concat(items) }); update(); });
  };
  const imgs = d.files.map((f, i) => [f, i]).filter(([f]) => { const x = fileData(f[2]); return x && x.kind === 'image'; });
  const others = d.files.map((f, i) => [f, i]).filter(([f]) => { const x = fileData(f[2]); return !(x && x.kind === 'image'); });
  const remove = (i) => set({ files: d.files.filter((_, j) => j !== i) });
  return html`<div class="col" style="gap:8px">
    <span class="label" style="margin:0">Allegati${d.files.length ? ' · ' + d.files.length : ''}</span>
    ${imgs.length ? html`<div class="attgrid">${imgs.map(([[n, sz, key], i]) => html`<div class="attimg"><button type="button" class="attthumb" aria-label=${'Apri ' + n} onClick=${() => open('filePreview', { name: n, size: sz, fkey: key })}><img src=${fileData(key).url} alt=${n} /></button><span class="xs ellipsis" style="max-width:100%">${n}</span><button type="button" class="attx" aria-label=${'Togli ' + n} onClick=${() => remove(i)}><${Ic} n="x" s="s" /></button></div>`)}</div>` : null}
    ${others.map(([[n, sz, key], i]) => { const x = fileData(key); return html`<div class="row attrow"><button type="button" class="row grow" style="appearance:none;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;padding:0;gap:10px;min-width:0" aria-label=${'Apri ' + n} onClick=${() => open('filePreview', { name: n, size: sz, fkey: key })}><span class="badge" style="width:34px;height:34px;padding:0;justify-content:center;border-radius:10px;flex:none"><${Ic} n=${x && x.kind === 'text' ? 'terminal' : x && x.kind === 'pdf' ? 'copy' : IMG.test(n) ? 'image' : 'clip'} s="s" /></span><div class="col grow" style="min-width:0"><span class="sm b ellipsis">${n}</span><span class="muted xs">${sz}${x && x.kind === 'text' ? ' · anteprima disponibile' : ''}</span></div></button><button type="button" class="ibtn q" style="width:30px;height:30px" aria-label=${'Togli ' + n} onClick=${() => remove(i)}><${Ic} n="x" s="s" /></button></div>`; })}
    ${up ? html`<div class="row sm muted" style="gap:8px"><${Ic} n="loader" s="s" cls="spin" />Caricamento di ${up} file…</div>` : null}
    <input type="file" multiple hidden ref=${ref} onChange=${(e) => { add(e.target.files); e.target.value = ''; }} />
    <button type="button" class=${'dropz' + (over ? ' on' : '')} onClick=${() => ref.current.click()} onDragOver=${(e) => { e.preventDefault(); setOver(true); }} onDragLeave=${() => setOver(false)} onDrop=${(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}><${Ic} n="upload" s="s" />${over ? 'Rilascia qui i file' : 'Aggiungi foto, PDF o altri file'}</button>
  </div>`;
}

export function FilePreviewDlg({ name, size, fkey }) {
  const x = fileData(fkey);
  return html`<${Modal} title=${name} sub=${size} icon=${x && x.kind === 'image' ? 'image' : 'clip'} wide=${860}>
    ${x && x.kind === 'image' ? html`<div class="attbig"><img src=${x.url} alt=${name} /></div>`
      : x && x.kind === 'text' ? html`<div class="code" style="white-space:pre-wrap;max-height:60vh;overflow:auto">${x.text}</div>`
      : html`<div class="col" style="align-items:center;gap:10px;padding:30px;text-align:center"><span class="badge" style="width:64px;height:64px;padding:0;justify-content:center;border-radius:18px"><${Ic} n=${x && x.kind === 'pdf' ? 'copy' : 'clip'} s="xl" /></span><span class="md">${name}</span><span class="muted sm" style="max-width:420px;line-height:1.5">${x ? (x.kind === 'pdf' ? 'Nell’app il PDF si apre in una nuova scheda. Nel prototipo non posso mostrarlo qui dentro.' : 'Anteprima non disponibile per questo tipo di file.') : 'È un file di esempio della demo: non ha un contenuto da mostrare. Allegane uno tuo per vedere l’anteprima.'}</span></div>`}
  </${Modal}>`;
}

function linkItems(d, set) {
  if (!d.owner || d.owner[0] !== 'p') return null;
  const pid = d.owner[1];
  return [{ label: 'Nessun collegamento', on: !d.link, onSelect: () => set({ link: null }) }, { header: 'Pull request' }, ...S.prs.filter((r) => r.proj === pid).map((r) => ({ label: '#' + r.id + ' · ' + r.pkg + ' ' + r.to, icon: 'pr', on: d.link && d.link[0] === 'pr' && d.link[1] === r.id, onSelect: () => set({ link: ['pr', r.id] }) })),
    { header: 'Issue' }, ...S.issues.filter((i) => i.proj === pid).map((i) => ({ label: '#' + i.num + ' · ' + i.title, icon: 'issue', on: d.link && d.link[0] === 'issue' && d.link[1] === i.num, onSelect: () => set({ link: ['issue', i.num] }) })),
    { header: 'Esecuzioni' }, ...S.runs.filter((r) => r.proj === pid).slice(0, 4).map((r) => ({ label: r.wf + ' #' + r.id, icon: 'play', on: d.link && d.link[0] === 'run' && d.link[1] === r.id, onSelect: () => set({ link: ['run', r.id] }) }))];
}
const linkLabel = (l) => !l ? 'Nessun collegamento' : l[0] === 'pr' ? 'PR #' + l[1] : l[0] === 'issue' ? 'Issue #' + l[1] : 'Run #' + l[1];

export function TaskDlg({ id, draft }) {
  const orig = id ? T(id) : null;
  const [d, setD] = useState(() => (orig ? clone(orig) : clone(draft || newTaskDraft())));
  const [err, setErr] = useState({});
  const [showAct, setShowAct] = useState(false);
  const set = (p) => setD((cur) => Object.assign({}, cur, p));
  const titleRef = useRef(null);
  const focusTitle = () => { const el = titleRef.current; if (el) { el.focus(); el.select(); } };
  if (id && !orig) return html`<${Modal} title="Task non trovato"><p class="muted">La bozza non è più disponibile.</p></${Modal}>`;
  const isNew = !orig;
  const cols = d.owner ? colsFor(d.owner) : S.baseCols;
  const col = cols.find((c) => c.id === d.col) || cols.find((c) => c.cat === d.cat) || cols[0];
  const group = orig && orig.group ? S.tasks.filter((t) => t.group === orig.group) : [];
  const li = linkItems(d, set);
  const submit = () => {
    const e = {};
    if (!d.title.trim()) e.title = 'Scrivi un titolo.';
    if (!d.many && !d.owner) e.owner = 'Scegli un progetto.';
    if (d.many && d.owners.length < 2) e.owner = 'Scegli almeno due progetti';
    if (e.owner && d.many) set({ tried: true });
    setErr(e); if (Object.keys(e).length) { if (e.title) setTimeout(focusTitle, 0); return; }
    const out = Object.assign({}, d, { col: col.id, cat: col.cat });
    if (orig && orig.group && (orig.title !== d.title || orig.desc !== d.desc || orig.prio !== d.prio)) { close(); open('applyAll', { draft: out, count: group.length - 1 }); return; }
    close(); saveTask(out);
  };
  const copyLink = () => { try { navigator.clipboard.writeText(location.href.split('#')[0] + '#board').then(() => toast('Link copiato'), () => toast('Copia non riuscita', { kind: 'fail' })); } catch (x) { toast('Copia non riuscita', { kind: 'fail' }); } };
  const right = html`<div class="col" style="gap:14px">
    <${OwnerPicker} d=${d} set=${(p) => { set(p); setErr({}); }} isNew=${isNew} />${err.owner && !d.many ? html`<span class="c-fail sm">${err.owner}</span>` : null}
    ${d.many ? null : html`<div class="col" style="gap:6px"><span class="label" style="margin:0">Stato</span><div class="row wrap" style="gap:6px">${cols.map((c) => html`<button type="button" class=${'chip' + (col.id === c.id ? ' on' : '')} onClick=${() => set({ col: c.id, cat: c.cat })}><${ColDot} col=${c} />${c.name}</button>`)}</div></div>`}
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Priorità</span><div class=${'prioseg p-' + d.prio}><${Seg} full=${true} value=${d.prio} onChange=${(v) => set({ prio: v })} options=${['low', 'medium', 'high'].map((v) => [v, html`<span class=${'dot ' + PRIO[v][2]}></span>${PRIO[v][0]}`])} /></div></div>
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Tipo</span><${Seg} full=${true} value=${d.type} onChange=${(v) => set({ type: v })} options=${[['fix', 'Fix'], ['feature', 'Feature']]} /></div>
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Collega a PR o issue</span>${li ? html`<${Dropdown} chip=${false} cls="btn-w" icon="link" label=${html`<span class="grow" style="text-align:left">${linkLabel(d.link)}</span>`} items=${li} width=${320} />` : html`<span class="muted sm">${d.many ? 'Il collegamento si sceglie su ogni task del gruppo.' : 'Le aree non hanno un repository: niente PR o issue da collegare.'}</span>`}
      ${d.link ? html`<${Btn} size="sm" kind="q" cls="acc" onClick=${() => { close(); go(d.link[0] === 'pr' ? 'pr-' + d.link[1] : d.link[0] === 'run' ? 'run-' + d.link[1] : 'issue'); }}>Apri ${linkLabel(d.link)}</${Btn}>` : null}</div>
    ${group.length ? html`<div class="card col" style="padding:12px;gap:8px"><span class="b row" style="gap:6px"><${Ic} n="layers" s="s" />Stesso task in ${group.length} progetti</span><span class="muted sm">${group.filter((t) => ['done', 'released'].includes(t.cat)).length} completati · ${group.filter((t) => !['done', 'released'].includes(t.cat)).length} da completare</span>${group.map((t, i) => html`<button type="button" class=${'item tight' + (t.id === orig.id ? ' sel' : '')} style="border-radius:10px;min-height:38px" onClick=${() => { if (t.id === orig.id) return; close(); open('task', { id: t.id }); }}><${OwnerTile} owner=${t.owner} /><span class="grow sm">${ownerName(t.owner)}${t.id === orig.id ? ' · questo' : ''}</span><${ColDot} col=${taskCol(t)} /><span class="muted xs">${taskCol(t).name}</span></button>`)}</div>` : null}
  </div>`;
  const left = html`<div class="col" style="gap:16px">
    <div class="col" style="gap:6px"><input class="field" style=${'font-size:21px;font-weight:700;height:50px;' + (isPhone() ? '' : 'border:0;background:transparent;padding:0')} placeholder="Cosa c'è da fare?" aria-label="Titolo" value=${d.title} onInput=${(e) => { set({ title: e.target.value }); setErr({}); }} ref=${(el) => { titleRef.current = el; if (el && isNew && !d.title && !el.dataset.f) { el.dataset.f = 1; setTimeout(() => el.focus(), 60); } }} />${err.title ? html`<button type="button" class="c-fail sm" style="appearance:none;border:0;background:none;padding:0;font:inherit;text-align:left;cursor:text" onClick=${focusTitle}>${err.title}</button>` : null}</div>
    <${Field} id="t-desc" label="Descrizione"><textarea id="t-desc" class="field" rows="4" placeholder="Aggiungi dettagli, link, note…" value=${d.desc} onInput=${(e) => set({ desc: e.target.value })}></textarea></${Field}>
    <${Checklist} d=${d} set=${set} />
    <${Attachments} d=${d} set=${set} />
    ${orig ? html`<div class="col" style="gap:8px"><button type="button" class="row" style="appearance:none;border:0;background:none;font:inherit;color:inherit;cursor:pointer;padding:0" aria-expanded=${showAct} onClick=${() => setShowAct(!showAct)}><span class="label grow" style="margin:0;text-align:left">Attività · ${orig.activity.length}</span><${Ic} n=${showAct ? 'up' : 'down'} s="s" cls="muted" /></button>${showAct ? html`<div class="col fade" style="gap:8px">${orig.activity.length ? orig.activity.slice().reverse().map(([w, t]) => html`<div class="row" style="gap:10px;align-items:flex-start"><span class="dot d-acc" style="margin-top:6px"></span><span class="grow sm t2">${t}</span><span class="muted xs">${w}</span></div>`) : html`<span class="muted sm">Nessun movimento.</span>`}</div>` : null}</div>` : null}
  </div>`;
  const crumb = isNew ? 'Nuovo task' : ownerName(orig.owner) + ' · ' + taskCol(orig).name + ' · creato il ' + orig.created;
  return html`<${Modal} title=${isNew ? 'Nuovo task' : 'Dettaglio task'} sub=${isNew ? null : crumb} wide=${920} phoneFull=${true} noPad=${true}
    footer=${html`${isNew ? html`<${Btn} icon="mic" onClick=${() => { close(); open('voice', {}); }}>Detta</${Btn}>` : html`<${Btn} kind="d" icon="trash" onClick=${() => confirmDialog({ title: 'Eliminare il task?', body: 'Checklist e attività vengono eliminate insieme al task.', okLabel: 'Elimina task', danger: true, onOk: () => { close(); deleteTask(orig.id); } })}>${isPhone() ? '' : 'Elimina task'}</${Btn}><${IB} icon="copy" label="Copia link al task" onClick=${copyLink} />`}<span class="grow"></span><${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" onClick=${submit}>${isNew ? (d.many && d.owners.length > 1 ? 'Crea ' + d.owners.length + ' task' : 'Crea task') : 'Salva modifiche'}</${Btn}>`}>
    ${isPhone() ? html`<div class="col" style="gap:18px;padding:6px 20px 16px">${left}${right}</div>`
      : html`<div style="display:grid;grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);min-height:0"><div style="padding:8px 24px 22px">${left}</div><div style="padding:16px 22px 22px;border-left:1px solid var(--line)">${right}</div></div>`}
  </${Modal}>`;
}

export function ApplyAllDlg({ draft, count }) {
  return html`<${Modal} title="Hai cambiato titolo, descrizione o priorità" icon="layers" footer=${html`<${Btn} size="lg" onClick=${() => { close(); saveTask(draft); }}>Solo a questa</${Btn}><${Btn} size="lg" kind="p" onClick=${() => { close(); saveTask(draft); update((s) => s.tasks.forEach((t) => { if (t.group === draft.group && t.id !== draft.id) { t.title = draft.title; t.desc = draft.desc; t.prio = draft.prio; } })); toast('Modifica applicata a tutte le ' + (count + 1) + ' copie'); }}>A tutte</${Btn}>`}>
    <p class="t2">Applico la modifica anche alle altre ${count} copie?</p>
  </${Modal}>`;
}

// ---------- dettatura ----------
const SAID = 'allora per orbital aggiungere il filtro per autore nelle pull request ehm priorità media mettilo in da fare e collegalo alla issue 139 nella checklist aggiornare la query aggiungere il menu e scrivere i test';
export function VoiceDlg() {
  const scen = U.scen.voice;
  const [phase, setPhase] = useState(scen === 'no_mic' ? 'error' : 'listen');
  const [paused, setPaused] = useState(false);
  const [n, setN] = useState(0);
  const [sec, setSec] = useState(0);
  const [typed, setTyped] = useState('');
  const words = SAID.split(' ');
  useEffect(() => {
    if (phase !== 'listen' || paused) return undefined;
    const i = setInterval(() => { setN((x) => Math.min(words.length, x + 1)); }, 170);
    const j = setInterval(() => setSec((x) => x + 1), 1000);
    return () => { clearInterval(i); clearInterval(j); };
  }, [phase, paused]);
  const said = (typed || words.slice(0, n).join(' ')).trim();
  const finish = () => { setPhase('work'); setTimeout(() => setPhase(scen === 'no_key' || scen === 'rate_limited' ? 'fallback' : 'summary'), 1500); };
  const draft = newTaskDraft({ owner: ['p', 'orbital'], title: 'Filtro per autore nelle pull request', desc: 'Nel centro Dependabot poter filtrare le PR per autore (dependabot, renovate, persone).', cat: 'todo', prio: 'medium', type: 'feature', link: ['issue', 139], checklist: [['Aggiornare la query delle PR', false], ['Aggiungere il menu di filtro', false], ['Scrivere i test', false]], fromVoice: true });
  const fallbackDraft = newTaskDraft({ owner: null, title: '', desc: said, fromVoice: true });
  const mm = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  let body; let footer;
  if (phase === 'error') {
    body = html`<div class="banner" style="background:var(--fail-bg);color:var(--fail-fg)"><${Ic} n="alert" s="s" />Non trovo un microfono collegato: controlla che sia attivo e selezionato nel browser.</div><${Field} id="v-typed" label="Oppure scrivi qui"><textarea id="v-typed" class="field" rows="4" value=${typed} onInput=${(e) => setTyped(e.target.value)} placeholder="Cosa c'è da fare?"></textarea></${Field}>`;
    footer = html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" disabled=${!typed.trim()} onClick=${finish}>Fatto, compila</${Btn}>`;
  } else if (phase === 'listen') {
    body = html`<div class="col" style="align-items:center;gap:16px;text-align:center;padding:6px 0">
      <span class=${'badge vbadge ' + (paused ? '' : 'b-fail')}>${paused ? 'In pausa' : html`<span class="dot d-fail pulse"></span>In ascolto · ${mm}`}</span>
      <button type="button" class=${'mic vmic' + (paused ? ' off' : '')} aria-label=${paused ? 'Riprendi la dettatura' : 'Metti in pausa la dettatura'} onClick=${() => setPaused(!paused)}><${Ic} n=${paused ? 'mic' : 'pause'} s="xl" /></button>
      ${paused ? html`<span class="muted sm">Tocca il microfono per continuare a dettare</span>` : html`<div class="wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>`}
      <div class=${'vtrans' + (said.length > 160 ? ' long' : '') + (said.length > 320 ? ' xlong' : '')} aria-live="polite" ref=${(el) => { if (el) el.scrollTop = el.scrollHeight; }}>${said || html`<span class="muted">Inizia a parlare…</span>`}</div>
      <span class="muted sm" style="max-width:520px">Parla in modo naturale: progetto, cosa c'è da fare, priorità, colonna, passaggi della checklist e PR o issue da collegare.</span>
    </div>
    <details><summary class="acc sm b" style="cursor:pointer">Oppure scrivi qui</summary><textarea class="field" rows="3" style="margin-top:8px" aria-label="Scrivi il task" value=${typed} onInput=${(e) => setTyped(e.target.value)}></textarea></details>`;
    footer = html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" disabled=${!said} onClick=${finish}>Fatto, compila</${Btn}>`;
  } else if (phase === 'work') {
    body = html`<div class="col" style="align-items:center;gap:14px;padding:40px 0;text-align:center"><${Ic} n="spark" s="xl" cls="acc spin" /><span class="md">Sto compilando il task…</span><span class="muted sm">Riscrivo il testo e cerco progetto, colonna e PR collegate</span><div class="col" style="gap:8px;width:min(360px,100%)"><div class="shimmer skel"></div><div class="shimmer skel" style="width:70%"></div><div class="shimmer skel" style="width:85%"></div></div></div>`;
    footer = null;
  } else if (phase === 'fallback') {
    body = html`<div class="banner" style="background:var(--warn-bg);color:var(--warn-fg);flex-direction:column;align-items:flex-start;gap:4px"><b>${scen === 'rate_limited' ? 'Limite gratuito di Groq raggiunto per ora' : "L'AI non ha compilato i campi"}</b><span class="sm" style="font-weight:500">${scen === 'rate_limited' ? 'Ho messo il testo nella descrizione. Completa tu i campi o riprova tra qualche minuto.' : 'Manca la chiave Groq: ho messo il testo nella descrizione. La aggiungi in Impostazioni › Intelligenza artificiale.'}</span></div>
      <div class="card pad col" style="gap:6px"><span class="eyebrow">Hai detto</span><span class="t2">${said}</span></div>`;
    footer = html`${scen === 'no_key' ? html`<${Btn} onClick=${() => { close(); go('impostazioni-ia'); }}>Aggiungi la chiave</${Btn}>` : html`<${Btn} onClick=${finish}>Riprova</${Btn}>`}<span class="grow"></span><${Btn} size="lg" kind="p" onClick=${() => { close(); open('task', { draft: fallbackDraft }); }}>Continua nel modulo</${Btn}>`;
  } else {
    body = html`<div class="row" style="gap:8px"><${Badge} c="b-acc" icon="spark">Riscritto dall'AI</${Badge}><span class="muted sm">Non viene creato nulla finché non premi Crea task</span></div>
      <div class="g-auto" style="--min:150px;--gap:10px">${[['Progetto', html`<span class="row" style="gap:6px"><${PT} p=${P('orbital')} s="s" style="width:18px;height:18px;font-size:9px;border-radius:5px" />orbital</span>`], ['Colonna', 'Da fare'], ['Priorità', html`<span class="c-warn">Media</span>`], ['Collegato a', 'Issue #139']].map(([k, v]) => html`<div class="card col" style="padding:12px;gap:4px"><span class="muted xs">${k}</span><span class="b">${v}</span></div>`)}</div>
      <div class="card pad col" style="gap:8px"><span class="muted xs">Titolo</span><span class="md">${draft.title}</span><span class="muted xs" style="margin-top:6px">Descrizione</span><span class="t2">${draft.desc}</span><span class="muted xs" style="margin-top:6px">Checklist · ${draft.checklist.length} voci</span>${draft.checklist.map(([t]) => html`<span class="row t2 sm" style="gap:8px"><span class="check" style="width:18px;height:18px"></span>${t}</span>`)}</div>
      <details><summary class="muted sm" style="cursor:pointer">Hai detto</summary><p class="t2 sm" style="margin-top:6px;line-height:1.5">«${said}»</p></details>`;
    footer = html`<${Btn} icon="mic" onClick=${() => { setN(0); setSec(0); setTyped(''); setPhase('listen'); }}>Ridetta</${Btn}><${Btn} icon="pencil" onClick=${() => { close(); open('task', { draft }); }}>${isPhone() ? 'Modifica' : 'Modifica nel modulo'}</${Btn}><span class="grow"></span><${Btn} size="lg" kind="p" onClick=${() => { close(); saveTask(draft); }}>Crea task</${Btn}>`;
  }
  return html`<${Modal} title=${phase === 'summary' ? 'Ecco cosa creerei' : 'Nuovo task a voce'} icon="mic" wide=${620} footer=${footer}>${body}</${Modal}>`;
}
