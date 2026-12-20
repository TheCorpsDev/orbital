// Stato condiviso del prototipo: dati (persistiti nel browser) + stato dell'interfaccia.
import { seed, CATEGORIES } from './data.js?v=70';

const KEY = 'orbital-proto-a-data-v3';
const UKEY = 'orbital-proto-a-ui-v3';

function load(k, fallback) {
  try { const raw = localStorage.getItem(k); if (raw) return JSON.parse(raw); } catch (e) { /* storage non disponibile */ }
  return fallback();
}

export let S = load(KEY, seed);
if (!S || S.v !== 3) S = seed();
// dati salvati prima che ruoli e tag avessero colore e icona: completa con i predefiniti
{ const d = { r1: ['blue', 'terminal'], r2: ['orange', 'rocket'], r3: ['violet', 'copy'] };
  (S.roles || []).forEach((r) => { if (!r.color) r.color = (d[r.id] || ['gray'])[0]; if (!r.icon) r.icon = (d[r.id] || [0, 'layers'])[1]; });
  (S.tags || []).forEach((t) => { if (!t.icon) t.icon = 'tag'; }); }

export const U = Object.assign({
  device: 'auto', devOpen: false, overlays: [], toasts: [], menu: null, splash: true,
  scen: { offline: false, update: false, syncFailed: false, empty: false, allGood: false, voice: 'ok', callback: 'ok', github: 'ok' },
  syncing: false, sel: [], reorder: false,
}, load(UKEY, () => ({})), { overlays: [], toasts: [], menu: null, splash: true, syncing: false, sel: [], reorder: false, devOpen: false });

const subs = new Set();
let saveT = null;
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
export function emit() { subs.forEach((f) => f()); }
export function update(fn) {
  if (fn) fn(S, U);
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(UKEY, JSON.stringify({ device: U.device, scen: U.scen })); } catch (e) { /* ignora */ }
  }, 150);
  emit();
}
export function resetDemo() { S = seed(); S.authed = true; U.overlays = []; U.sel = []; update(); toast('Dati della demo ripristinati'); }

// ---------- scorciatoie: ⌘ su Apple, Ctrl su Windows e Linux ----------
export const IS_MAC = /Mac|iPhone|iPad|iPod/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent);
export const kbd = (k) => (IS_MAC ? '⌘' : 'Ctrl+') + k;

// ---------- navigazione ----------
export function route() { return (location.hash || '').replace(/^#/, ''); }
export function go(r) {
  // su desktop e tablet le notifiche sono un pannello sotto la campanella, non una pagina
  if (r === 'notifiche' && U.layout !== 'phone') { U.menu = null; U.notifOpen = !U.notifOpen; emit(); return; }
  U.notifOpen = false; U.menu = null; U.overlays = []; if (route() === r) { emit(); return; }
  // pila delle pagine visitate, gestita dal prototipo (non dipende dalla cronologia del browser)
  U.stack = (U.stack || []).concat(route()).slice(-40);
  location.hash = r;
}
export function back(fallback) {
  U.notifOpen = false; U.menu = null; U.overlays = [];
  const stack = U.stack || [];
  let target = stack.length ? stack.pop() : (fallback || '');
  U.stack = stack;
  if (target === route()) target = fallback || '';
  if (target === route()) { emit(); return; }
  location.hash = target;
}

// ---------- notifiche a comparsa ----------
let tid = 0;
export function toast(msg, opts = {}) {
  const id = ++tid;
  U.toasts = U.toasts.concat({ id, msg, kind: opts.kind || 'ok', undo: opts.undo || null });
  emit();
  setTimeout(() => { U.toasts = U.toasts.filter((t) => t.id !== id); emit(); }, opts.ms || 2800);
}

// ---------- sovrapposizioni ----------
export function open(type, props = {}) { U.menu = null; U.overlays = U.overlays.concat({ type, props, key: Date.now() + Math.random() }); emit(); }
export function close() { U.overlays = U.overlays.slice(0, -1); emit(); }
export function closeAll() { U.overlays = []; emit(); }
export function confirmDialog(props) { open('confirm', props); }
export function openMenu(anchor, items, opts = {}) {
  const app = document.querySelector('.app');
  if (!app || !anchor) return;
  const ar = app.getBoundingClientRect();
  const scale = ar.width / app.offsetWidth || 1;
  const r = anchor.getBoundingClientRect();
  const w = opts.width || 240;
  let left = (r.left - ar.left) / scale;
  const top = (r.bottom - ar.top) / scale + 6;
  if (opts.alignRight) left = (r.right - ar.left) / scale - w;
  left = Math.max(8, Math.min(left, app.offsetWidth - w - 8));
  U.menu = { items, top, left, width: w, title: opts.title || '', footer: opts.footer || null, above: (r.top - ar.top) / scale - 6, appH: app.offsetHeight };
  emit();
}

// ---------- dati derivati ----------
export const P = (id) => S.projects.find((p) => p.id === id);
export const projects = () => S.projectOrder.map(P).filter((p) => p && !p.archived);
export const letter = (name) => (name || '?').replace(/^[^a-zA-Z0-9]+/, '').charAt(0).toUpperCase();
export const pc = (p) => 'pc-' + (p ? p.color : 'gray');
export const tagOf = (id) => S.tags.find((t) => t.id === id);
export const area = (id) => S.areas.find((a) => a.id === id);
export const role = (id) => S.roles.find((r) => r.id === id);

export const CI = {
  ok: { b: 'b-ok', l: 'Riuscita', i: 'ic-checkc', d: 'd-ok', c: 'c-ok' },
  fail: { b: 'b-fail', l: 'Fallita', i: 'ic-xc', d: 'd-fail', c: 'c-fail' },
  run: { b: 'b-warn', l: 'In corso', i: 'ic-loader spin', d: 'd-warn', c: 'c-warn' },
  skip: { b: '', l: 'Annullata', i: 'ic-skip', d: '', c: 'muted' },
  none: { b: '', l: 'Nessuna CI', i: 'ic-clock', d: '', c: 'muted' },
};
export const KIND = { patch: '', minor: 'b-info', major: 'b-major', sicurezza: 'b-fail' };
export const PRIO = { high: ['Alta', 'b-fail', 'd-fail'], medium: ['Media', 'b-warn', 'd-warn'], low: ['Bassa', 'b-ok', 'd-ok'] };
export const TYPE = { fix: 'Fix', feature: 'Feature' };
export const EVENT = { push: 'push', pull_request: 'pull request', schedule: 'pianificato', workflow_dispatch: 'manuale' };
export const CAT_LABEL = Object.fromEntries(CATEGORIES);
export const CAT_DOT = { todo: 'd-info', in_progress: 'd-warn', review: 'd-acc', done: 'd-ok', released: 'd-violet' };

export const openPrs = () => (U.scen.allGood || U.scen.empty ? [] : S.prs.filter((r) => r.state === 'open' && P(r.proj) && !P(r.proj).archived));
export const isReady = (r) => r.ci === 'ok' && r.kind !== 'major';
export const readyPrs = () => openPrs().filter(isReady);
export const failedRuns = () => (U.scen.allGood || U.scen.empty ? [] : S.runs.filter((r) => r.ci === 'fail'));
export const unread = () => S.notifications.filter((n) => n.unread).length;
export const projectCi = (p) => {
  if (U.scen.allGood) return 'ok';
  const rs = S.runs.filter((r) => r.proj === p.id && r.branch === p.branch);
  return rs.length ? rs[0].ci : p.ci;
};

// colonne della board per un proprietario ['p', id] o ['a', id]
export function colsFor(owner) {
  if (!owner) return S.baseCols;
  const k = owner[0] === 'p' ? owner[1] : 'area:' + owner[1];
  return S.ownCols[k] || S.baseCols;
}
export function ownerName(owner) {
  if (!owner) return 'Da scegliere';
  if (owner[0] === 'p') { const p = P(owner[1]); return p ? p.name : '?'; }
  const a = area(owner[1]); return a ? a.name : '?';
}
export function ownerColor(owner) {
  if (!owner) return 'gray';
  if (owner[0] === 'p') { const p = P(owner[1]); return p ? p.color : 'gray'; }
  const a = area(owner[1]); return a ? a.color : 'teal';
}
export function taskCol(t) {
  const cols = colsFor(t.owner);
  return cols.find((c) => c.id === t.col) || cols.find((c) => c.cat === t.cat) || cols[0];
}
export const T = (id) => S.tasks.find((t) => t.id === id);

// ---------- azioni ----------
export function syncAll(msg) {
  U.syncing = true; emit();
  setTimeout(() => { U.syncing = false; update(); toast(msg || 'Sincronizzazione completata'); }, 1400);
}
export function mergePrs(ids, opts = {}) {
  update((s) => {
    s.prs.forEach((r) => { if (ids.includes(r.id)) r.state = 'merged'; });
    s.notifications.unshift({ id: Date.now(), kind: 'ok', title: ids.length + ' pull request mergiate', body: opts.deleteBranch === false ? 'branch mantenuti' : 'branch eliminati', when: 'adesso', day: 'today', via: 'app', unread: false, to: ['page', 'dependabot'] });
  });
  U.sel = U.sel.filter((x) => !ids.includes(x));
  toast(ids.length === 1 ? 'Pull request mergiata' : ids.length + ' pull request mergiate');
}
export function rerunRuns(ids) {
  update((s) => s.runs.forEach((r) => { if (ids.includes(r.id)) { r.ci = 'run'; r.when = 'adesso'; } }));
  toast(ids.length === 1 ? 'Esecuzione riavviata' : 'Esecuzioni riavviate');
  setTimeout(() => {
    update((s) => s.runs.forEach((r) => { if (ids.includes(r.id) && r.ci === 'run') r.ci = 'ok'; }));
    toast(ids.length === 1 ? 'Esecuzione riuscita' : ids.length + ' esecuzioni riuscite');
  }, 5000);
}
export function cancelRun(id) { update((s) => { const r = s.runs.find((x) => x.id === id); if (r) r.ci = 'skip'; }); toast('Esecuzione annullata'); }
export function readAll() { update((s) => s.notifications.forEach((n) => { n.unread = false; })); toast('Notifiche segnate come lette'); }
export function mute(until) { update((s) => { s.prefs.mutedUntil = until; }); toast(until ? 'Notifiche silenziate fino alle ' + until : 'Notifiche riattivate'); }

export function saveTask(draft) {
  let created = 0;
  update((s) => {
    if (draft.id) {
      const t = s.tasks.find((x) => x.id === draft.id);
      const prevCol = taskCol(t).name;
      Object.assign(t, draft);
      const c = taskCol(t);
      t.cat = c.cat;
      if (c.name !== prevCol) t.activity.push(['adesso', 'Spostato da ' + prevCol + ' a ' + c.name]);
      return;
    }
    const owners = draft.many && draft.owners && draft.owners.length > 1 ? draft.owners : [draft.owner];
    const gid = owners.length > 1 ? 'g' + Date.now() : null;
    owners.forEach((o) => {
      const cols = colsFor(o);
      const col = cols.find((c) => c.cat === draft.cat) || cols[0];
      s.tasks.push(Object.assign({}, draft, { id: s.nextTaskId++, owner: o, col: col.id, cat: col.cat, created: 'oggi', group: gid, activity: [['adesso', draft.fromVoice ? 'Creato a voce' : 'Creato']] }));
      created += 1;
    });
    if (draft.link && draft.link[0] === 'issue') { const is = s.issues.find((i) => i.num === draft.link[1]); if (is) is.taskId = s.nextTaskId - 1; }
  });
  toast(draft.id ? 'Task aggiornato' : created > 1 ? created + ' task creati, uno per progetto' : 'Task creato');
}
export function deleteTask(id) { update((s) => { s.tasks = s.tasks.filter((t) => t.id !== id); s.issues.forEach((i) => { if (i.taskId === id) i.taskId = null; }); }); toast('Task eliminato'); }
export function moveTask(id, colId, beforeId) {
  update((s) => {
    const t = s.tasks.find((x) => x.id === id);
    const cols = colsFor(t.owner);
    const c = cols.find((x) => x.id === colId) || cols.find((x) => x.cat === (S.baseCols.find((b) => b.id === colId) || {}).cat) || cols[0];
    const prev = taskCol(t).name;
    t.col = c.id; t.cat = c.cat;
    if (prev !== c.name) t.activity.push(['adesso', 'Spostato da ' + prev + ' a ' + c.name]);
    if (beforeId) { s.tasks = s.tasks.filter((x) => x.id !== id); const i = s.tasks.findIndex((x) => x.id === beforeId); s.tasks.splice(i < 0 ? s.tasks.length : i, 0, t); }
  });
}
export function newTaskDraft(extra = {}) {
  return Object.assign({ id: null, owner: ['p', 'orbital'], title: '', desc: '', cat: 'todo', col: null, prio: 'medium', type: 'feature', checklist: [], files: [], link: null, many: false, owners: [] }, extra);
}
