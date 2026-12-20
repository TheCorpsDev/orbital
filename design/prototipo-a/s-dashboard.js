// Pagina principale a widget: griglia a quadretti personalizzabile (sposta, ridimensiona, nascondi, aggiungi).
import { html, useState, useEffect, useRef, useLayoutEffect } from './lib.js?v=70';
import { S, U, update, emit, go, open, close, toast, syncAll, projects, P, projectCi, openPrs, readyPrs, failedRuns, unread, mergePrs, rerunRuns, CI, tagOf, taskCol, openMenu, newTaskDraft, role } from './store.js?v=70';
import { COLOR_HEX } from './data.js?v=70';
import { Ic, PT, Btn, IB, Badge, CiBadge, KindBadge, PrioBadge, Bars, Ring, Modal, ColDot, Sortable } from './ui.js?v=70';
import { projStats, NotifRow } from './s-overview.js?v=70';

// ---------- catalogo dei widget ----------
// def: [w, h] predefiniti per numero di colonne (4 telefono, 6 tablet, 8 desktop, 10 schermo grande); 0 = nascosto
const WIDGETS = [
  { id: 'summary', title: 'Riepilogo', icon: 'grid', desc: 'PR pronte, CI fallite, major e task in corso in un solo riquadro', min: [2, 1], max: [10, 4], chrome: false, def: { 4: [4, 2], 6: 0, 8: 0, 10: 0 } },
  { id: 'greeting', title: 'Saluto', icon: 'sun', desc: 'Data, stato della sincronizzazione e cosa c’è da fare', min: [1, 1], max: [10, 2], chrome: false, def: { 4: 0, 6: [6, 1], 8: [8, 1], 10: [10, 1] } },
  { id: 'ready', title: 'PR pronte', icon: 'merge', desc: 'Pull request con CI verde, patch o minor', min: [1, 1], max: [10, 6], def: { 4: 0, 6: [2, 2], 8: [2, 2], 10: [2, 2] } },
  { id: 'ci', title: 'CI fallite', icon: 'xc', desc: 'Workflow da sistemare, con Riesegui', min: [1, 1], max: [10, 6], def: { 4: 0, 6: [2, 2], 8: [2, 2], 10: [2, 2] } },
  { id: 'major', title: 'Major da valutare', icon: 'alert', desc: 'Aggiornamenti con possibili breaking change', min: [1, 1], max: [10, 6], def: { 4: 0, 6: [2, 2], 8: [2, 2], 10: [2, 2] } },
  { id: 'tasks', title: 'Task in corso', icon: 'board', desc: 'Avanzamento dei task e delle checklist', min: [1, 1], max: [10, 6], def: { 4: 0, 6: [3, 2], 8: [2, 2], 10: [2, 2] } },
  { id: 'health', title: 'Salute CI', icon: 'play', desc: 'Percentuale di esecuzioni riuscite e storico', min: [1, 1], max: [10, 4], def: { 4: 0, 6: [3, 2], 8: [3, 3], 10: [2, 2] } },
  { id: 'todo', title: 'Da sistemare', icon: 'inbox', desc: 'Coda unica: CI rotte, sicurezza, major, issue', min: [1, 1], max: [10, 8], def: { 4: [4, 4], 6: [6, 3], 8: [3, 4], 10: [4, 4] } },
  { id: 'projects', title: 'Progetti', icon: 'folder', desc: 'I tuoi progetti con stato CI e contatori', min: [1, 1], max: [10, 8], def: { 4: [4, 3], 6: [6, 4], 8: [5, 4], 10: [6, 4] } },
  { id: 'activity', title: 'Attività', icon: 'bell', desc: 'Ultime notifiche', min: [1, 1], max: [10, 8], def: { 4: [4, 3], 6: [3, 3], 8: [3, 3], 10: [4, 3] } },
  { id: 'quick', title: 'Azioni rapide', icon: 'zap', desc: 'Nuovo task, dettatura, sincronizza, cerca', min: [1, 1], max: [6, 4], def: { 4: [4, 1], 6: [3, 3], 8: [2, 3], 10: [2, 3] } },
  { id: 'board', title: 'Board', icon: 'board', desc: 'Quanti task in ogni colonna', min: [1, 1], max: [10, 6], def: { 4: 0, 6: 0, 8: 0, 10: [4, 3] } },
  { id: 'runs', title: 'Ultime Actions', icon: 'play', desc: 'Esecuzioni recenti di tutti i progetti', min: [1, 1], max: [10, 6], def: { 4: 0, 6: 0, 8: 0, 10: 0 } },
  { id: 'issues', title: 'Issue aperte', icon: 'issue', desc: 'Issue senza task, da convertire', min: [1, 1], max: [10, 6], def: { 4: 0, 6: 0, 8: 0, 10: 0 } },
];
const BY = Object.fromEntries(WIDGETS.map((w) => [w.id, w]));
const PRESETS = [[1, 1], [1, 2], [2, 1], [2, 2], [3, 2], [4, 2], [2, 3], [3, 3], [4, 3], [4, 4], [6, 2], [6, 3], [6, 4], [8, 4]];

export function colsFor(width) { return width < 560 ? 4 : width < 900 ? 6 : width < 1500 ? 8 : 10; }
function defaults(cols) { return WIDGETS.map((w) => (w.def[cols] ? { id: w.id, w: w.def[cols][0], h: w.def[cols][1], hidden: false } : { id: w.id, w: Math.min(4, cols), h: 3, hidden: true })); }
function getLayout(cols) {
  if (!S.dashV2) { S.dashV2 = true; if (S.dash) delete S.dash[4]; }
  if (!S.dash) S.dash = {};
  const saved = S.dash[cols];
  if (!saved) return defaults(cols);
  const known = saved.filter((x) => BY[x.id]);
  WIDGETS.forEach((w) => { if (!known.some((x) => x.id === w.id)) known.push({ id: w.id, w: Math.min(4, cols), h: 3, hidden: true }); });
  return known;
}
const clampSize = (it, cols) => { const d = BY[it.id]; return { w: Math.max(Math.min(d.min[0], cols), Math.min(it.w, d.max[0], cols)), h: Math.max(d.min[1], Math.min(it.h, d.max[1])) }; };

// impacchettamento "primo posto libero" in ordine: compatto e prevedibile mentre si trascina
export function pack(items, cols) {
  const rows = [];
  const free = (x, y, w, h) => { for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) if (rows[j] && rows[j][i]) return false; return true; };
  const mark = (x, y, w, h) => { for (let j = y; j < y + h; j += 1) { rows[j] = rows[j] || []; for (let i = x; i < x + w; i += 1) rows[j][i] = true; } };
  const out = {};
  items.forEach((it) => {
    const { w, h } = clampSize(it, cols);
    for (let y = 0; ; y += 1) {
      let placed = false;
      for (let x = 0; x <= cols - w; x += 1) if (free(x, y, w, h)) { mark(x, y, w, h); out[it.id] = { x, y, w, h }; placed = true; break; }
      if (placed) break;
    }
  });
  out.__rows = rows.length;
  return out;
}

// ---------- contenuto dei widget (si adatta a w × h e ai pixel disponibili) ----------
// Regola: più spazio = più dettagli. Prima il numero, poi l'elenco che riempie l'altezza, poi i dettagli extra.
const fits = (px, row) => Math.max(0, Math.floor(px / row));
const plain = 'appearance:none;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;padding:0;';
const Big = ({ n, label, tone, onClick, size }) => html`<button type="button" class="col wbig" style=${plain + 'gap:2px'} onClick=${onClick}><span class=${'count num ' + (tone || '')} style=${'font-size:' + (size || 'clamp(28px,4.2cqi,44px)') + ';font-weight:780;letter-spacing:-.03em;line-height:1;--n:' + n}></span><span class="t2 sm ellipsis">${label}</span></button>`;

// riepilogo di ogni widget per le misure minime (1×1, 1×N, N×1)
function summary(id) {
  const ready = readyPrs(); const failed = failedRuns(); const majors = openPrs().filter((r) => r.kind === 'major');
  const doing = S.tasks.filter((t) => t.cat === 'in_progress');
  const todo = failed.length + openPrs().filter((r) => r.kind === 'sicurezza').length + majors.length + (U.scen.allGood ? 0 : S.issues.filter((i) => !i.taskId).length);
  const m = {
    greeting: { icon: 'sun', n: ready.length + failed.length + majors.length, label: 'da sistemare', tone: 'acc', go: () => go('notifiche') },
    ready: { icon: 'merge', n: ready.length, label: 'PR pronte', tone: 'c-ok', go: () => (ready.length ? open('merge', {}) : go('dependabot')), act: ready.length ? ['Mergia', () => open('merge', {})] : null },
    ci: { icon: 'xc', n: failed.length, label: 'CI fallite', tone: 'c-fail', go: () => { U.runF = 'fail'; go('actions'); }, act: failed.length ? ['Riesegui', () => rerunRuns(failed.map((r) => r.id))] : null },
    major: { icon: 'alert', n: majors.length, label: 'major', tone: 'c-warn', go: () => { U.depF = { type: 'major' }; go('dependabot'); } },
    tasks: { icon: 'board', n: doing.length, label: 'task in corso', tone: 'acc', go: () => go('board') },
    health: { icon: 'play', n: 92, label: '% CI riuscite', tone: 'c-ok', go: () => go('actions'), pct: true },
    todo: { icon: 'inbox', n: todo, label: 'da sistemare', tone: todo ? 'c-fail' : 'c-ok', go: () => go(U.layout === 'phone' ? 'notifiche' : 'actions') },
    projects: { icon: 'folder', n: projects().length, label: 'progetti', tone: '', go: () => go(U.layout === 'phone' ? 'progetti' : 'impostazioni-progetti') },
    activity: { icon: 'bell', n: unread(), label: 'non lette', tone: unread() ? 'acc' : '', go: () => go('notifiche') },
    quick: { icon: 'plus', n: null, label: 'Nuovo task', tone: 'acc', go: () => open('task', {}) },
    board: { icon: 'board', n: S.tasks.filter((t) => !['done', 'released'].includes(t.cat)).length, label: 'task aperti', tone: '', go: () => go('board') },
    runs: { icon: 'play', n: S.runs.filter((r) => r.ci === 'run').length, label: 'in corso', tone: 'c-warn', go: () => go('actions') },
    issues: { icon: 'issue', n: U.scen.allGood ? 0 : S.issues.filter((i) => !i.taskId).length, label: 'issue senza task', tone: 'c-ok', go: () => go('issue') },
  };
  return m[id];
}
function Compact({ id, w, h, wp, hp }) {
  const s = summary(id);
  const def = BY[id];
  const tall = h >= 2 && w === 1;
  if (h === 1 && w >= 2) {
    return html`<button type="button" class="row wcompact" style=${plain + 'height:100%;width:100%;gap:12px;padding:0 14px'} onClick=${s.go}>
      <span class=${'badge ' + (s.tone === 'c-fail' ? 'b-fail' : s.tone === 'c-ok' ? 'b-ok' : s.tone === 'c-warn' ? 'b-warn' : 'b-acc')} style="width:40px;height:40px;padding:0;justify-content:center;border-radius:12px;flex:none"><${Ic} n=${s.icon} /></span>
      ${s.n !== null ? html`<span class=${'count num ' + s.tone} style=${'font-size:28px;font-weight:780;letter-spacing:-.03em;--n:' + s.n}></span>` : null}
      <div class="col grow" style="min-width:0"><span class="b sm ellipsis">${s.pct ? 'CI riuscite' : s.label}</span>${wp > 300 ? html`<span class="muted xs ellipsis">${def.title}</span>` : null}</div>
      ${s.act && wp > 260 ? html`<span class="btn btn-sm" onClick=${(e) => { e.stopPropagation(); s.act[1](); }}>${s.act[0]}</span>` : null}
    </button>`;
  }
  return html`<button type="button" class="col wcompact" style=${plain + 'height:100%;width:100%;align-items:center;justify-content:center;gap:' + (hp < 90 ? 2 : 6) + 'px;text-align:center;padding:6px'} onClick=${s.go} aria-label=${def.title}>
    <${Ic} n=${s.icon} s=${hp < 90 ? 's' : ''} cls=${s.tone || 'muted'} />
    ${s.n !== null ? html`<span class=${'count num ' + s.tone} style=${'font-size:' + (hp < 90 ? 22 : 32) + 'px;font-weight:780;letter-spacing:-.03em;line-height:1;--n:' + s.n}></span>${s.pct ? html`<span class="xs b">%</span>` : null}` : null}
    ${hp >= 90 ? html`<span class="muted xs" style="line-height:1.2">${s.label}</span>` : null}
    ${tall && s.act ? html`<span class="btn btn-sm" style="margin-top:6px" onClick=${(e) => { e.stopPropagation(); s.act[1](); }}>${s.act[0]}</span>` : null}
  </button>`;
}

// testa con numero + azione, poi elenco che riempie tutta l'altezza rimasta
function ListW({ head, action, rows, rowH, hp, empty, more }) {
  const phone = U.layout === 'phone';
  const headH = phone ? 52 : 64;
  const rh = phone ? Math.min(rowH, 36) : rowH;
  const n = fits(hp - headH - (rows.length > fits(hp - headH, rh) ? 18 : 0), rh);
  return html`<div class="col" style="height:100%;gap:6px;min-height:0">
    <div class="row between" style="gap:8px;align-items:flex-start">${head}${action || null}</div>
    ${rows.length ? html`<div class="list grow wfill" style="overflow:hidden;min-height:0">${rows.slice(0, n)}</div>` : html`<span class="muted sm">${empty}</span>`}
    ${rows.length > n && n > 0 ? html`<button type="button" class="muted xs" style=${plain} onClick=${more}>e altre ${rows.length - n} →</button>` : null}
  </div>`;
}
const Row = ({ children, onClick, h = 40 }) => html`<button type="button" class="row" style=${plain + 'width:100%;gap:8px;min-height:' + h + 'px'} onClick=${onClick}>${children}</button>`;

function WGreeting({ w, h, wp }) {
  const ready = readyPrs().length; const failed = failedRuns().length; const majors = openPrs().filter((r) => r.kind === 'major').length;
  const todo = ready + failed + majors;
  return html`<div class="row" style="height:100%;gap:14px;padding:0 6px;flex-wrap:${h > 1 ? 'wrap' : 'nowrap'};align-content:center">
    <div class="col grow" style="min-width:0;gap:2px"><span class="muted sm ellipsis" style="font-weight:560">Lunedì 10 novembre · ${U.syncing ? 'sincronizzazione in corso…' : 'sincronizzato 2 min fa'}</span><span class="ellipsis" style=${'font-size:' + (wp >= 600 ? 26 : 19) + 'px;font-weight:720;letter-spacing:-.02em'}>${todo ? (wp >= 600 ? `Buongiorno, ci sono ${todo} cose da sistemare` : `${todo} cose da sistemare`) : 'Tutto in ordine'}</span></div>
    ${wp >= 760 ? html`<div class="row" style="gap:6px">${ready ? html`<span class="badge b-ok">${ready} pronte</span>` : null}${failed ? html`<span class="badge b-fail">${failed} CI</span>` : null}${majors ? html`<span class="badge b-major">${majors} major</span>` : null}</div>` : null}
    ${wp >= 400 ? html`<${IB} icon="sync" label="Sincronizza" q=${false} cls=${U.syncing ? 'syncing' : ''} onClick=${() => syncAll()} />` : null}
  </div>`;
}
function WReady({ wp, hp }) {
  const list = readyPrs(); const wide = wp > 320;
  return html`<${ListW} hp=${hp} rowH=${wide ? 46 : 40} empty="Niente da mergiare." more=${() => go('dependabot')}
    head=${html`<${Big} n=${list.length} label="pronte, CI verde" tone="c-ok" onClick=${() => go('dependabot')} />`}
    action=${list.length ? (wp < 230 ? html`<${IB} icon="merge" label="Mergia tutte" q=${false} cls="okic" onClick=${() => open('merge', {})} />` : html`<${Btn} kind="ok" size="sm" icon="merge" onClick=${() => open('merge', {})}>${wide ? 'Mergia tutte' : 'Mergia'}</${Btn}>`) : null}
    rows=${list.map((r) => html`<div class="row" style=${'gap:8px;min-height:' + (wide ? 46 : 40) + 'px'}><${PT} p=${P(r.proj)} s="s" /><button type="button" class="col grow" style=${plain + 'min-width:0'} onClick=${() => go('pr-' + r.id)}><span class="mono sm b ellipsis">${r.pkg}</span>${wide ? html`<span class="muted xs ellipsis">${P(r.proj).name} · ${r.from} → ${r.to}</span>` : null}</button>${wp > 420 ? html`<${KindBadge} k=${r.kind} />` : null}${wide ? html`<${Btn} size="sm" kind="q" cls="c-ok" onClick=${() => mergePrs([r.id])}>Mergia</${Btn}>` : html`<button type="button" class="ibtn q" style="width:30px;height:30px" aria-label=${'Mergia ' + r.pkg} onClick=${() => mergePrs([r.id])}><${Ic} n="merge" s="s" cls="c-ok" /></button>`}</div>`)} />`;
}
function WCi({ wp, hp }) {
  const list = failedRuns(); const wide = wp > 320;
  return html`<${ListW} hp=${hp} rowH=${wide ? 46 : 40} empty="Tutte le CI sono verdi." more=${() => { U.runF = 'fail'; go('actions'); }}
    head=${html`<${Big} n=${list.length} label="workflow falliti" tone="c-fail" onClick=${() => { U.runF = 'fail'; go('actions'); }} />`}
    action=${list.length ? (wp < 230 ? html`<${IB} icon="rerun" label="Riesegui tutte" q=${false} onClick=${() => rerunRuns(list.map((r) => r.id))} />` : html`<${Btn} size="sm" icon="rerun" onClick=${() => rerunRuns(list.map((r) => r.id))}>${wide ? 'Riesegui tutte' : 'Riesegui'}</${Btn}>`) : null}
    rows=${list.map((r) => html`<div class="row" style=${'gap:8px;min-height:' + (wide ? 46 : 40) + 'px'}><${Ic} n="xc" s="s" cls="c-fail" /><button type="button" class="col grow" style=${plain + 'min-width:0'} onClick=${() => go('run-' + r.id)}><span class="sm b ellipsis">${P(r.proj).name} · ${r.wf}</span>${wide ? html`<span class="muted xs mono ellipsis">${r.branch} · ${r.when}</span>` : null}</button><button type="button" class="ibtn q" style="width:30px;height:30px" aria-label=${'Riesegui ' + r.wf} onClick=${() => rerunRuns([r.id])}><${Ic} n="rerun" s="s" /></button></div>`)} />`;
}
function WMajor({ wp, hp }) {
  const list = openPrs().filter((r) => r.kind === 'major'); const wide = wp > 320;
  return html`<${ListW} hp=${hp} rowH=${wide ? 46 : 40} empty="Nessuna major in attesa." more=${() => { U.depF = { type: 'major' }; go('dependabot'); }}
    head=${html`<${Big} n=${list.length} label="major da valutare" tone="c-warn" onClick=${() => { U.depF = { type: 'major' }; go('dependabot'); }} />`}
    rows=${list.map((r) => html`<${Row} h=${wide ? 46 : 40} onClick=${() => go('pr-' + r.id)}><${PT} p=${P(r.proj)} s="s" /><div class="col grow" style="min-width:0"><span class="mono sm b ellipsis">${r.pkg} ${r.to}</span>${wide ? html`<span class="muted xs ellipsis">${P(r.proj).name} · da ${r.from}</span>` : null}</div><${CiBadge} ci=${r.ci} short=${true} /></${Row}>`)} />`;
}
function WTasks({ wp, hp }) {
  const doing = S.tasks.filter((t) => t.cat === 'in_progress');
  const doneP = Math.round((S.tasks.filter((t) => ['done', 'released'].includes(t.cat)).length / S.tasks.length) * 100);
   return html`<${ListW} hp=${hp} rowH=${U.layout === 'phone' ? 44 : 52} empty="Nessun task in corso." more=${() => go('board')}
    head=${html`<div class="col" style="gap:6px;min-width:0;flex:1"><${Big} n=${doing.length} label=${doneP + '% della board completata'} tone="acc" onClick=${() => go('board')} /><div class="prog" style="flex:none;max-width:220px"><i style=${'width:' + doneP + '%'}></i></div></div>`}
    action=${wp > 260 ? html`<${Btn} size="sm" icon="plus" onClick=${() => open('task', {})}>Task</${Btn}>` : null}
    rows=${doing.map((t) => { const d = t.checklist.filter((c) => c[1]).length; return html`<button type="button" class="col" style=${plain + 'width:100%;gap:5px;min-height:52px;justify-content:center'} onClick=${() => open('task', { id: t.id })}><span class="sm b ellipsis">${t.title}</span>${t.checklist.length ? html`<div class="row" style="gap:8px"><div class="prog"><i style=${'width:' + Math.round((d / t.checklist.length) * 100) + '%'}></i></div><span class="muted xs mono">${d}/${t.checklist.length}</span></div>` : html`<span class="muted xs">${P(t.owner[1]) ? P(t.owner[1]).name : ''}</span>`}</button>`; })} />`;
}
function WHealth({ wp, hp }) {
  const wfs = [...new Set(S.runs.map((r) => r.proj + '|' + r.wf))].map((k) => { const [pid, w] = k.split('|'); const rs = S.runs.filter((r) => r.proj === pid && r.wf === w); return { pid, w, last: rs[0], rate: Math.round((rs.filter((r) => r.ci === 'ok').length / rs.length) * 100) }; }).sort((a, b) => a.rate - b.rate);
  const wide = wp >= 260;
  const ring = Math.round(Math.max(64, Math.min(150, wide ? Math.min(hp * 0.5, wp * 0.38) : Math.min(hp * 0.42, wp * 0.7))));
  const stats = [['Fallite oggi', failedRuns().length, 'c-fail'], ['In corso', S.runs.filter((r) => r.ci === 'run').length, 'c-warn'], ['Durata media', '2m 34s', ''], ['Esecuzioni 30 g', '1.284', '']];
  const statN = Math.max(2, Math.min(4, Math.floor((wide ? ring : 90) / 26)));
  const topH = wide ? ring : ring + statN * 24 + 10;
  let left = hp - topH - 12;
  const showBars = left >= 44; if (showBars) left -= 50;
  const wfN = fits(left - 26, 34);
  return html`<div class="col" style="height:100%;gap:12px;min-height:0">
    <div class=${wide ? 'row' : 'col'} style=${'gap:' + (wide ? 18 : 10) + 'px;align-items:center'}>
      <${Ring} p=${92} size=${ring}><span style=${'font-size:' + Math.round(ring / 4.6) + 'px'}>92%</span></${Ring}>
      <div class="col grow" style="gap:6px;min-width:0;width:100%">${stats.slice(0, statN).map(([l, v, c]) => html`<div class="row between" style="gap:8px"><span class="t2 sm ellipsis">${l}</span><span class=${'mono b ' + c}>${v}</span></div>`)}</div>
    </div>
    ${showBars ? html`<div class="col" style="gap:6px"><div class="row between"><span class="muted xs">Ultime 24 esecuzioni</span><span class="muted xs">${wide ? 'verde riuscita · rosso fallita' : ''}</span></div><${Bars} s="oooooofooooooooofooooof" l=${true} /></div>` : null}
    ${wfN > 0 ? html`<div class="col grow" style="gap:0;min-height:0;overflow:hidden"><span class="muted xs" style="padding-bottom:4px">Workflow meno affidabili</span><div class="list">${wfs.slice(0, wfN).map((x) => html`<${Row} h=${34} onClick=${() => go('run-' + x.last.id)}><${PT} p=${P(x.pid)} s="s" style="width:20px;height:20px;font-size:9px;border-radius:6px" /><span class="sm grow ellipsis">${P(x.pid).name} · ${x.w}</span><div class="prog" style="max-width:${wide ? 80 : 40}px"><i style=${'width:' + x.rate + '%;background:' + (x.rate >= 90 ? 'var(--ok)' : x.rate >= 70 ? 'var(--warn)' : 'var(--fail)')}></i></div><span class="mono xs" style="width:34px;text-align:right">${x.rate}%</span></${Row}>`)}</div></div>` : null}
  </div>`;
}
function WTodo({ wp, hp }) {
  const items = [
    ...failedRuns().map((r) => ({ k: 'b-fail', i: 'xc', t: (r.branch === 'main' ? 'CI fallita su main' : r.wf + ' fallito'), s: P(r.proj).name + ' · ' + r.wf + ' #' + r.id, go: 'run-' + r.id })),
    ...openPrs().filter((r) => r.kind === 'sicurezza').map((r) => ({ k: 'b-fail', i: 'shield', t: 'Sicurezza: ' + r.pkg, s: P(r.proj).name + ' · ' + r.to + ' pronta', go: 'pr-' + r.id })),
    ...openPrs().filter((r) => r.kind === 'major').map((r) => ({ k: 'b-major', i: 'alert', t: 'Major: ' + r.pkg + ' ' + r.to, s: P(r.proj).name, go: 'pr-' + r.id })),
    ...(U.scen.allGood ? [] : S.issues.filter((i) => !i.taskId).map((i) => ({ k: 'b-info', i: 'issue', t: 'Issue #' + i.num, s: P(i.proj).name + ' · ' + i.title, go: 'issue' }))),
  ];
  if (!items.length) return html`<div class="col" style="height:100%;align-items:center;justify-content:center;gap:8px;text-align:center"><${Ring} p=${100} size=${64}><${Ic} n="check" /></${Ring}><span class="b">Tutto in ordine</span></div>`;
  const wide = wp > 220; const rh = U.layout === 'phone' ? (wide ? 44 : 38) : wide ? 50 : 42;
  const n = fits(hp - 26, rh);
  return html`<div class="col" style="height:100%;gap:4px;min-height:0"><div class="list grow wfill" style="overflow:hidden">${items.slice(0, n).map((x) => html`<${Row} h=${rh} onClick=${() => go(x.go)}><span class=${'badge ' + x.k} style="width:30px;height:30px;padding:0;justify-content:center;border-radius:9px;flex:none"><${Ic} n=${x.i} /></span><div class="col grow" style="min-width:0"><span class="sm b ellipsis">${x.t}</span>${wide ? html`<span class="muted xs ellipsis">${x.s}</span>` : null}</div>${wp > 300 ? html`<${Ic} n="right" s="s" cls="muted" />` : null}</${Row}>`)}</div><span class="muted xs">${items.length > n ? 'e altre ' + (items.length - n) : items.length + ' in tutto'}</span></div>`;
}
// PR aperte da persone (oltre a quelle di Dependabot) e workflow mostrato nelle ultime Actions
const HUMAN_PRS = { orbital: 1, cqrs: 0, fattura: 2, studio: 0, pantry: 1, infra: 0 };
const WF_FILE = { orbital: 'ci.yml', cqrs: 'tests.yml', fattura: 'ci.yml', studio: 'deploy.yml', pantry: 'ci.yml', infra: 'deploy.yml' };
const CI_PILL = { ok: ['Riuscita', 'var(--ok)', 'var(--ok-bg)', 'var(--ok-fg)'], fail: ['Fallita', 'var(--fail)', 'var(--fail-bg)', 'var(--fail-fg)'], run: ['In corso', 'var(--warn)', 'var(--warn-bg)', 'var(--warn-fg)'], none: ['Nessuna CI', 'var(--muted)', 'var(--soft)', 'var(--muted)'] };
const tagPill = (t) => { const c = COLOR_HEX[t.color] || '#64748B'; return html`<span class="tagpill" style=${`color:${c};background:color-mix(in srgb,${c} 14%,transparent);border-color:color-mix(in srgb,${c} 45%,transparent)`}>${t.name}</span>`; };
const prStats = (p) => { const dep = p.st.prs; return { open: dep + (HUMAN_PRS[p.id] || 0), dep, issues: p.st.issues }; };

function ProjectCardFull({ p }) {
  const ci = CI_PILL[p.st.ci] || CI_PILL.none; const n = prStats(p);
  const runs = (p.bars + 'o').slice(0, 12).split('');
  return html`<div class="pfull solid" onClick=${() => go('progetto-' + p.id)}>
    <div class="row" style="gap:12px;align-items:flex-start"><${PT} p=${p} s="l" /><div class="col grow" style="min-width:0;gap:2px"><button type="button" class="pname md ellipsis" onClick=${(e) => { e.stopPropagation(); go('progetto-' + p.id); }}>${p.name}</button><span class="muted sm">aggiornato ${p.updated}</span></div><span class="cipill" style=${`background:${ci[2]};color:${ci[3]}`}><span class="dot" style=${'background:' + ci[1]}></span>${ci[0]}</span></div>
    ${p.tags.length ? html`<div class="row wrap ptags" style="gap:6px">${p.tags.map((id) => tagOf(id)).filter(Boolean).map(tagPill)}</div>` : null}
    <div class="row wrap prepos" style="gap:6px">${p.repos.map((r) => html`<span class="repochip"><b>${r.name.split('/')[1]}</b> · ${(role(r.role) || { name: '' }).name}</span>`)}</div>
    <div class="pstats">
      <button type="button" class="pstat" onClick=${(e) => { e.stopPropagation(); go('progetto-' + p.id + '-pr'); }}><span class="lg num">${n.open}</span><span class="muted xs">PR aperte</span></button>
      <button type="button" class=${'pstat' + (n.dep ? ' warn' : '')} onClick=${(e) => { e.stopPropagation(); U.depF = {}; go('dependabot'); }}><span class="lg num">${n.dep}</span><span class="xs">Dependabot</span></button>
      <button type="button" class="pstat" onClick=${(e) => { e.stopPropagation(); go('progetto-' + p.id + '-issue'); }}><span class="lg num">${n.issues}</span><span class="muted xs">Issue</span></button>
    </div>
    <div class="col" style="gap:6px"><div class="row between pruns-h"><span class="muted xs">Ultime 12 Actions</span><span class="mono xs t2">${WF_FILE[p.id] || 'ci.yml'}</span></div><div class="runsq">${runs.map((b) => html`<i class=${b === 'o' ? '' : b}></i>`)}</div></div>
  </div>`;
}

function WProjects({ w, wp, hp }) {
  const list = projects().map((p) => Object.assign({}, p, { st: projStats(p) }));
  // scheda completa (come nella versione precedente) quando c'è spazio
  const fullH = 300;
  const perFull = Math.max(1, Math.floor((wp + 12) / 342)); // larghezza minima ~330 px: nessun testo tagliato
  if (hp >= fullH && U.layout !== 'phone') {
    return html`<div class="wscroll noscroll" style=${'display:grid;grid-template-columns:repeat(' + perFull + ',minmax(0,1fr));gap:12px;height:100%;overflow:auto;align-content:start;padding:6px 4px 8px;margin:-6px -4px 0'}>${list.map((p) => html`<${ProjectCardFull} p=${p} key=${p.id} />`)}</div>`;
  }

  const per = Math.max(1, Math.floor(wp / 280));
  const cardH = U.layout === 'phone' ? 150 : 158;
  if (U.layout !== 'phone' && (hp >= cardH && per >= 2 || hp >= cardH * 2)) {
    const shown = list.slice(0, per * Math.max(1, Math.floor((hp + 10) / (cardH + 10))));
    return html`<div style=${'display:grid;grid-template-columns:repeat(' + per + ',minmax(0,1fr));grid-auto-rows:' + cardH + 'px;gap:10px;height:calc(100% + 6px);overflow:hidden;align-content:start;padding:6px 4px 0;margin:-6px -4px 0'}>${shown.map((p) => { const n = prStats(p); return html`<button type="button" class="pcard solid wpc" style="padding:12px;gap:10px;border-radius:16px" onClick=${() => go('progetto-' + p.id)}><div class="row" style="gap:10px"><${PT} p=${p} /><div class="col grow" style="min-width:0"><span class="b ellipsis">${p.name}</span><span class="muted xs ellipsis">${p.tags.map((t) => tagOf(t) && tagOf(t).name).join(' · ') || 'Senza tag'}</span></div><${CiBadge} ci=${p.st.ci} short=${true} /></div><div class="row" style="gap:6px"><div class="stat" style="padding:5px 8px"><span class="b num sm">${n.open}</span><span class="muted xs">PR aperte</span></div><div class=${'stat' + (n.dep ? ' warnstat' : '')} style="padding:5px 8px"><span class="b num sm">${n.dep}</span><span class="xs">Dependabot</span></div><div class="stat" style="padding:5px 8px"><span class="b num sm">${n.issues}</span><span class="muted xs">Issue</span></div></div><${Bars} s=${p.bars} /></button>`; })}</div>`;
  }
  const wide = wp > 260;
  // telefono: sempre e solo la lista, una riga compatta per progetto
  if (U.layout === 'phone') {
    const narrow = wp < 250;
    return html`<div class="list wfill" style="height:100%;overflow:hidden">${list.slice(0, Math.max(1, fits(hp, 46))).map((p) => { const n = prStats(p); return html`<button type="button" class="prow" onClick=${() => go('progetto-' + p.id)}>
      <${PT} p=${p} s="s" />
      <span class="b ellipsis grow" style="min-width:0">${p.name}</span>
      <span class=${'dot ' + CI[p.st.ci].d} title=${(CI_PILL[p.st.ci] || CI_PILL.none)[0]}></span>
      ${narrow ? null : html`<span class="mchip"><${Ic} n="pr" s="s" />${n.open}</span><span class=${'mchip' + (n.dep ? ' warn' : '')}><${Ic} n="bot" s="s" />${n.dep}</span><span class="mchip"><${Ic} n="issue" s="s" />${n.issues}</span>`}
      <div class="runmini">${(p.bars + 'o').slice(-6).split('').map((b) => html`<i class=${b === 'o' ? '' : b}></i>`)}</div>
    </button>`; })}</div>`;
  }
  return html`<div class="list wfill" style="height:100%;overflow:hidden">${list.slice(0, fits(hp, U.layout === 'phone' ? 40 : 44)).map((p) => { const n = prStats(p); return html`<${Row} h=${44} onClick=${() => go('progetto-' + p.id)}><${PT} p=${p} s="s" /><span class="b sm grow ellipsis">${p.name}</span>${wide ? html`<span class="muted xs">${n.open} PR · ${n.dep} dep · ${n.issues} iss.</span><${Bars} s=${p.bars.slice(-6)} />` : null}<span class=${'dot ' + CI[p.st.ci].d}></span></${Row}>`; })}</div>`;
}
function WActivity({ wp, hp }) {
  const n = fits(hp - 4, U.layout === 'phone' ? (wp > 260 ? 50 : 40) : wp > 260 ? 56 : 46);
  if (wp <= 260) return html`<div class="list wfill" style="height:100%;overflow:hidden">${S.notifications.slice(0, n).map((x) => html`<${Row} h=${46} onClick=${() => go('notifiche')}><span class=${'dot ' + (x.kind === 'fail' ? 'd-fail' : x.kind === 'major' ? 'd-warn' : x.kind === 'ok' ? 'd-ok' : 'd-info')}></span><span class=${'sm ellipsis grow' + (x.unread ? ' b' : '')}>${x.title}</span><span class="muted xs">${x.when}</span></${Row}>`)}</div>`;
  return html`<div class="list wfill" style="height:100%;overflow:hidden;margin:0 -16px">${S.notifications.slice(0, n).map((x) => html`<${NotifRow} n=${x} compact=${true} key=${x.id} />`)}</div>`;
}
function WQuick({ wp, hp }) {
  const acts = [['plus', 'Nuovo task', () => open('task', {})], ['mic', 'Detta', () => open('voice', {})], ['merge', 'Mergia pronte', () => open('merge', {})], ['sync', 'Sincronizza', () => syncAll()], ['search', 'Cerca', () => open('search', {})], ['bell', 'Notifiche', () => go('notifiche')], ['board', 'Board', () => go('board')], ['play', 'Actions', () => go('actions')], ['settings', 'Impostazioni', () => go('impostazioni')]];
  const cols = Math.max(2, Math.min(4, Math.floor(wp / 92)));
  const rows = Math.max(1, Math.floor((hp + 8) / 68));
  const n = Math.min(acts.length, cols * rows);
  const labels = hp / rows >= 60;
  return html`<div style=${'display:grid;grid-template-columns:repeat(' + cols + ',minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:8px;height:100%'}>${acts.slice(0, n).map(([i, l, f]) => html`<button type="button" class="btn" style="height:auto;min-height:44px;flex-direction:column;gap:4px;border-radius:14px;padding:6px;white-space:normal;font-size:12px;line-height:1.15" onClick=${f} aria-label=${l}><${Ic} n=${i} />${labels ? l : null}</button>`)}</div>`;
}
function WBoard({ wp, hp }) {
  const cols = S.baseCols.map((c) => ({ c, ts: S.tasks.filter((t) => t.cat === c.cat) }));
  const max = Math.max(1, ...cols.map((x) => x.ts.length));
  const colors = { todo: 'var(--info)', in_progress: 'var(--warn)', review: 'var(--accent)', done: 'var(--ok)', released: '#8B5CF6' };
  if (wp >= 420 && hp >= 230) {
    const nc = Math.min(cols.length, Math.max(2, Math.floor(wp / 150)));
    const per = fits(hp - 44, 40);
    return html`<div style=${'display:grid;grid-template-columns:repeat(' + nc + ',minmax(0,1fr));gap:8px;height:100%;overflow:hidden'}>${cols.slice(0, nc).map(({ c, ts }) => html`<div class="kcol" style="padding:8px;gap:6px;border-radius:14px;overflow:hidden"><div class="row" style="gap:6px"><${ColDot} col=${c} /><span class="b sm ellipsis grow">${c.name}</span><span class="muted xs mono">${ts.length}</span></div>${ts.slice(0, per).map((t) => html`<button type="button" class="kcard" style="padding:7px 9px;border-radius:10px;font-size:12px;gap:2px" onClick=${() => open('task', { id: t.id })}><span class="b ellipsis" style="display:block">${t.title}</span></button>`)}</div>`)}</div>`;
  }
  const rh = Math.max(28, Math.min(44, Math.floor(hp / cols.length)));
  return html`<div class="col" style="height:100%;justify-content:space-around">${cols.map(({ c, ts }) => html`<${Row} h=${rh} onClick=${() => { U.bf = { cats: [c.cat] }; go('board'); }}><span class="sm ellipsis" style=${'width:' + (wp > 240 ? 100 : 70) + 'px'}>${c.name}</span><div class="prog" style="flex:2"><i style=${'width:' + Math.round((ts.length / max) * 100) + '%;background:' + colors[c.cat]}></i></div><span class="mono sm" style="width:20px;text-align:right">${ts.length}</span></${Row}>`)}</div>`;
}
function WRuns({ wp, hp }) {
  const wide = wp > 300;
  return html`<div class="list wfill" style="height:100%;overflow:hidden">${S.runs.slice(0, fits(hp, wide ? 46 : 40)).map((r) => html`<${Row} h=${wide ? 46 : 40} onClick=${() => go('run-' + r.id)}><${CiBadge} ci=${r.ci} short=${true} /><div class="col grow" style="min-width:0"><span class="sm b ellipsis">${P(r.proj).name} · ${r.wf}</span>${wide ? html`<span class="muted xs mono ellipsis">${r.branch}</span>` : null}</div>${wp > 380 ? html`<span class="muted xs mono">${r.dur}</span>` : null}<span class="muted xs">${r.when}</span></${Row}>`)}</div>`;
}
function WIssues({ wp, hp }) {
  const list = U.scen.allGood ? [] : S.issues.filter((i) => !i.taskId); const wide = wp > 300;
  return html`<${ListW} hp=${hp} rowH=${wide ? 48 : 42} empty="Tutte le issue hanno un task." more=${() => go('issue')}
    head=${html`<${Big} n=${list.length} label="senza task" tone="c-ok" onClick=${() => go('issue')} />`}
    rows=${list.map((i) => html`<div class="row" style=${'gap:8px;min-height:' + (wide ? 48 : 42) + 'px'}><${Ic} n="issue" s="s" cls="c-ok" /><div class="col grow" style="min-width:0"><span class="sm b ellipsis">${i.title}</span>${wide ? html`<span class="muted xs">${P(i.proj).name} · #${i.num}</span>` : null}</div>${wide ? html`<${Btn} size="sm" kind="q" onClick=${() => open('task', { draft: newTaskDraft({ owner: ['p', i.proj], title: i.title, desc: i.body, link: ['issue', i.num] }) })}>Task</${Btn}>` : null}</div>`)} />`;
}


// senza azioni da fare, al posto dei bottoni: la prossima cosa da sistemare o un messaggio
function sumNext(majors, doing) {
  const m = majors[0]; const t = doing[0];
  const [ic, tone, txt, f] = m ? ['alert', 'c-warn', html`<b>Major:</b> <span class="mono">${m.pkg} ${m.to}</span> · ${P(m.proj).name}`, () => go('pr-' + m.id)]
    : t ? ['board', 'acc', html`<b>In corso:</b> ${t.title}`, () => open('task', { id: t.id })]
    : ['check', 'c-ok', 'Niente da mergiare, CI tutte verdi', null];
  return html`<button type="button" class="sumnext" disabled=${!f} onClick=${f}><${Ic} n=${ic} s="s" cls=${tone} /><span class="grow ellipsis">${txt}</span>${f ? html`<${Ic} n="right" s="s" cls="muted" />` : null}</button>`;
}
function WSummary({ h, wp, hp }) {
  const ready = readyPrs(); const failed = failedRuns(); const majors = openPrs().filter((r) => r.kind === 'major');
  const doing = S.tasks.filter((t) => t.cat === 'in_progress');
  const todo = ready.length + failed.length + majors.length;
  const tiles = [
    [ready.length, 'Pronte', 'c-ok', 'merge', () => (ready.length ? open('merge', {}) : go('dependabot'))],
    [failed.length, 'CI fallite', 'c-fail', 'xc', () => { U.runF = 'fail'; go('actions'); }],
    [majors.length, 'Major', 'c-warn', 'alert', () => { U.depF = { type: 'major' }; go('dependabot'); }],
    [doing.length, 'Task', 'acc', 'board', () => go('board')],
  ];
  const showHead = hp >= 120; const showActs = hp >= 170;
  const per = wp >= 300 ? 4 : 2;
  return html`<div class="col" style="height:100%;gap:10px;padding:12px 2px 10px;min-height:0;justify-content:center">
    ${showHead ? html`<div class="row" style="gap:10px;padding:0 4px"><div class="col grow" style="min-width:0"><span class="b ellipsis" style="font-size:17px;letter-spacing:-.01em">${todo ? todo + ' cose da sistemare' : 'Tutto in ordine'}</span><span class="muted xs ellipsis">Lunedì 10 novembre · ${U.syncing ? 'sincronizzazione…' : 'sincronizzato 2 min fa'}</span></div><${IB} icon="sync" label="Sincronizza" q=${false} cls=${U.syncing ? 'syncing' : ''} onClick=${() => syncAll()} /></div>` : null}
    <div class="sumtiles" style=${'grid-template-columns:repeat(' + per + ',minmax(0,1fr))'}>${tiles.map(([n, l, tone, ic, f]) => html`<button type="button" class="sumtile" aria-label=${n + ' ' + l} onClick=${f}><span class=${'count num ' + tone} style=${'font-size:24px;font-weight:780;letter-spacing:-.03em;line-height:1;--n:' + n}></span><span class="sumlbl">${l}</span></button>`)}</div>
    ${showActs ? html`<div class="row" style="gap:8px">${ready.length ? html`<${Btn} kind="ok" size="sm" icon="merge" cls="grow" onClick=${() => open('merge', {})}>Mergia ${ready.length}</${Btn}>` : null}${failed.length ? html`<${Btn} size="sm" icon="rerun" cls="grow" onClick=${() => rerunRuns(failed.map((r) => r.id))}>Riesegui ${failed.length}</${Btn}>` : null}${!ready.length && !failed.length ? sumNext(majors, doing) : null}</div>` : null}
  </div>`;
}
const BODY = { summary: WSummary, greeting: WGreeting, ready: WReady, ci: WCi, major: WMajor, tasks: WTasks, health: WHealth, todo: WTodo, projects: WProjects, activity: WActivity, quick: WQuick, board: WBoard, runs: WRuns, issues: WIssues };
const LINK = { ready: 'dependabot', ci: 'actions', major: 'dependabot', tasks: 'board', todo: null, projects: 'impostazioni-progetti', activity: 'notifiche', board: 'board', runs: 'actions', issues: 'issue', health: 'actions' };

// ---------- griglia ----------
export function Dashboard({ edit, setEdit }) {
  const wrap = useRef(null);
  const [W, setW] = useState(0);
  const [work, setWork] = useState(null);
  const [dragId, setDragId] = useState(null);
  const [fresh, setFresh] = useState(null);
  const [leaving, setLeaving] = useState(null);
  const drag = useRef(null);
  const [need, setNeed] = useState({}); // px che mancano a un widget per mostrare tutto senza scorrere
  useLayoutEffect(() => {
    const el = wrap.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const cols = colsFor(W || 1000);
  const gap = cols === 4 ? 10 : 14;
  const cell = W ? (W - gap * (cols - 1)) / cols : 0;
  const rowH = cols === 4 ? Math.max(96, Math.min(cell * 1.15, 120)) : Math.max(76, Math.min(cell, 170));
  const stepX = cell + gap; const stepY = rowH + gap;
  const layout = work || getLayout(cols);
  const vis = layout.filter((x) => !x.hidden);
  const pos = pack(vis, cols);
  // se a un widget manca poco spazio, la sua ultima riga si allunga quanto serve:
  // tutti i widget che finiscono su quella riga si allungano insieme e restano allineati
  const rows = pos.__rows || 0;
  const rowAdd = new Array(rows).fill(0);
  if (!edit && !dragId) vis.forEach((it) => { const p = pos[it.id]; const n = need[it.id] || 0; if (p && n > 0) rowAdd[p.y + p.h - 1] = Math.max(rowAdd[p.y + p.h - 1], n); });
  const rowTop = [0]; for (let r = 0; r < rows; r += 1) rowTop.push(rowTop[r] + stepY + rowAdd[r]);
  const topOf = (y) => rowTop[Math.min(y, rows)] ?? y * stepY;
  const hOf = (p) => topOf(p.y + p.h) - topOf(p.y) - gap;
  const height = rows ? rowTop[rows] - gap : 0;
  useLayoutEffect(() => {
    const root = wrap.current; if (!root) return;
    const next = {};
    root.querySelectorAll('.wdg[data-wid]').forEach((el) => {
      const sc = el.querySelector('.wscroll'); if (!sc) return;
      let bottom = 0;
      for (const c of sc.children) bottom = Math.max(bottom, c.offsetTop + c.offsetHeight);
      if (!bottom) return;
      const pb = parseFloat(getComputedStyle(sc).paddingBottom) || 0;
      const add = Number(el.dataset.add) || 0;
      const base = sc.clientHeight - add; // altezza senza l'allungamento già applicato
      const miss = Math.ceil(bottom + pb - base);
      // allunga solo se la differenza è poca; altrimenti si scorre come prima
      if (miss > 0 && miss <= Math.max(80, base * 0.4)) next[el.dataset.wid] = miss;
    });
    if (JSON.stringify(next) !== JSON.stringify(need)) setNeed(next);
  });
  const commit = (next, msg) => { update((s) => { if (!s.dash) s.dash = {}; s.dash[cols] = next.map((x) => Object.assign({}, x)); }); setWork(null); if (msg) toast(msg, { ms: 1600 }); };
  useEffect(() => { setWork(null); }, [cols]);

  const startDrag = (e, id) => {
    if (!edit || e.button > 0) return;
    if (e.target.closest('.wtools') || e.target.closest('.wresize')) return;
    if (U.layout === 'phone' && !e.target.closest('.wgrip')) return;
    e.preventDefault();
    const el = e.currentTarget.closest('.wdg');
    const p = pos[id];
    drag.current = { mode: 'move', id, x0: e.clientX, y0: e.clientY, ox: p.x * stepX, oy: p.y * stepY, el, order: layout.slice(), idx: layout.findIndex((x) => x.id === id), scale: (wrap.current.getBoundingClientRect().width / wrap.current.offsetWidth) || 1 };
    try { el.setPointerCapture(e.pointerId); } catch (x) { /* */ }
    setWork(layout.slice()); setDragId(id);
  };
  const startResize = (e, id) => {
    e.preventDefault(); e.stopPropagation();
    const el = e.currentTarget.closest('.wdg');
    const it = layout.find((x) => x.id === id); const p = pos[id];
    drag.current = { mode: 'size', id, x0: e.clientX, y0: e.clientY, w0: p.w, h0: p.h, el, scale: (wrap.current.getBoundingClientRect().width / wrap.current.offsetWidth) || 1 };
    try { el.setPointerCapture(e.pointerId); } catch (x) { /* */ }
    setWork(layout.slice()); setDragId(id);
  };
  const onMove = (e) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.x0) / d.scale; const dy = (e.clientY - d.y0) / d.scale;
    if (d.mode === 'size') {
      const def = BY[d.id];
      const nw = Math.max(Math.min(def.min[0], cols), Math.min(def.max[0], cols, d.w0 + Math.round(dx / stepX)));
      const nh = Math.max(def.min[1], Math.min(def.max[1], d.h0 + Math.round(dy / stepY)));
      const cur = (work || layout).find((x) => x.id === d.id);
      if (cur && (cur.w !== nw || cur.h !== nh)) setWork((work || layout).map((x) => (x.id === d.id ? Object.assign({}, x, { w: nw, h: nh }) : x)));
      return;
    }
    d.px = d.ox + dx; d.py = d.oy + dy;
    if (!d.raf) d.raf = requestAnimationFrame(() => { d.raf = 0; if (d.el) d.el.style.transform = `translate3d(${d.px}px,${d.py}px,0) scale(1.03)`; });
    const gx = d.px / stepX; const gy = d.py / stepY;
    const base = (work || layout).filter((x) => x.id !== d.id);
    const me = (work || layout).find((x) => x.id === d.id);
    let best = null; let bestD = Infinity;
    for (let i = 0; i <= base.length; i += 1) {
      const cand = base.slice(0, i).concat(me, base.slice(i));
      const pp = pack(cand.filter((x) => !x.hidden), cols)[d.id];
      const dist = (pp.x - gx) ** 2 + ((pp.y - gy) * 1.2) ** 2;
      if (dist < bestD - 0.01) { bestD = dist; best = cand; }
    }
    if (best && best.map((x) => x.id).join() !== (work || layout).map((x) => x.id).join()) setWork(best);
  };
  const onUp = () => {
    const d = drag.current; if (!d) return;
    drag.current = null; if (d.raf) cancelAnimationFrame(d.raf);
    const final = work || layout;
    setDragId(null);
    commit(final);
  };
  const resizeTo = (id, w, h) => commit(layout.map((x) => (x.id === id ? Object.assign({}, x, { w, h }) : x)), BY[id].title + ' · ' + w + '×' + h);
  const hide = (id) => { setLeaving(id); setTimeout(() => { setLeaving(null); commit(layout.map((x) => (x.id === id ? Object.assign({}, x, { hidden: true }) : x)), BY[id].title + ' nascosto'); }, 220); };
  const show = (id) => { const it = layout.find((x) => x.id === id); const rest = layout.filter((x) => x.id !== id); commit(rest.concat(Object.assign({}, it, { hidden: false })), BY[id].title + ' aggiunto'); setFresh(id); setTimeout(() => setFresh(null), 600); };
  const nudge = (id, dir) => { const i = layout.findIndex((x) => x.id === id); const visIdx = layout.map((x, k) => [x, k]).filter(([x]) => !x.hidden); const vi = visIdx.findIndex(([x]) => x.id === id); const t = visIdx[vi + dir]; if (!t) return; const next = layout.slice(); [next[i], next[t[1]]] = [next[t[1]], next[i]]; commit(next); };
  const sizeMenu = (el, id) => {
    const def = BY[id]; const cur = pos[id];
    const opts = PRESETS.filter(([w, h]) => w >= Math.min(def.min[0], cols) && h >= def.min[1] && w <= Math.min(def.max[0], cols) && h <= def.max[1]);
    openMenu(el, [{ header: 'Dimensione in quadretti' }, ...opts.map(([w, h]) => ({ label: w + ' × ' + h, hint: w >= cols ? 'tutta la larghezza' : null, on: cur.w === w && cur.h === h, onSelect: () => resizeTo(id, w, h) })), '-', { label: 'Sposta prima', icon: 'left', onSelect: () => nudge(id, -1) }, { label: 'Sposta dopo', icon: 'right', onSelect: () => nudge(id, 1) }, '-', { label: 'Nascondi', icon: 'eye', onSelect: () => hide(id) }], { alignRight: true, width: 230 });
  };
  const hidden = layout.filter((x) => x.hidden);
  if (edit) U.dashHidden = hidden.length;

  return html`<div class="col" style="gap:14px;min-width:0">
    <div ref=${wrap} class=${'dash' + (edit ? ' edit' : '') + (dragId ? ' dragging-any' : '')} style=${'height:' + (height + (edit ? 8 : 0)) + 'px'} onPointerMove=${onMove} onPointerUp=${onUp} onPointerCancel=${onUp}>
      ${W ? html`
        ${dragId && drag.current && drag.current.mode === 'move' && pos[dragId] ? html`<div class="wph" style=${`transform:translate3d(${pos[dragId].x * stepX}px,${pos[dragId].y * stepY}px,0);width:${pos[dragId].w * stepX - gap}px;height:${pos[dragId].h * stepY - gap}px`}></div>` : null}
        ${vis.map((it, i) => {
          const p = pos[it.id]; const def = BY[it.id]; const B = BODY[it.id];
          const wp = p.w * stepX - gap; const hp = edit || dragId ? p.h * stepY - gap : hOf(p);
          const add = hp - (p.h * stepY - gap);
          const isDrag = dragId === it.id && drag.current && drag.current.mode === 'move';
          const tiny = p.w === 1 || (p.h === 1 && !['greeting', 'quick', 'summary'].includes(it.id));
          const tr = isDrag ? `translate3d(${drag.current.px ?? p.x * stepX}px,${drag.current.py ?? p.y * stepY}px,0) scale(1.03)` : `translate3d(${p.x * stepX}px,${topOf(p.y)}px,0)`;
          return html`<div key=${it.id} data-wid=${it.id} data-add=${add} class=${'wdg' + (isDrag ? ' drag' : '') + (dragId === it.id && !isDrag ? ' sizing' : '') + (fresh === it.id ? ' fresh' : '') + (leaving === it.id ? ' leave' : '')} style=${`transform:${tr};width:${wp}px;height:${hp}px;--wi:${i % 4}`} onPointerDown=${(e) => startDrag(e, it.id)} aria-label=${def.title + ', ' + p.w + ' per ' + p.h + ' quadretti'}>
            <div class=${'wshell ' + (def.chrome === false || tiny ? 'glass' : 'card') + (tiny ? ' tiny' : '')}>
              ${tiny ? html`<${Compact} id=${it.id} w=${p.w} h=${p.h} wp=${wp} hp=${hp} />` : def.chrome === false ? null : html`<div class="whead row"><${Ic} n=${def.icon} s="s" cls="muted" /><span class="b sm ellipsis grow">${def.title}</span>${!edit && LINK[it.id] && p.w >= 3 ? html`<button type="button" class="btn btn-sm btn-q acc" style="height:26px" onClick=${() => go(LINK[it.id])}>Apri</button>` : null}${!edit && it.id === 'projects' && p.w >= 3 ? html`<button type="button" class="btn btn-sm btn-q" style="height:26px" onClick=${() => open('reorderProjects', {})}>Riordina</button>` : null}</div>`}
              ${tiny ? null : html`<div class="wbody" style=${def.chrome === false ? 'padding:0 10px' : ''}><${B} w=${p.w} h=${p.h} wp=${wp - 32} hp=${hp - (def.chrome === false ? 0 : 44) - 20} /></div>`}
            </div>
            ${edit ? html`<button type="button" class="wgrip" aria-label=${'Trascina ' + def.title} title="Trascina per spostare"><${Ic} n="grip" s="s" /></button>
              <div class=${'wtools' + (wp < 200 ? ' mini' : '')}>${wp >= 260 ? html`<span class="wsize mono">${p.w}×${p.h}</span>` : null}<button type="button" class="ibtn" style="width:30px;height:30px" aria-haspopup="menu" aria-label=${'Dimensione e posizione di ' + def.title} onClick=${(e) => sizeMenu(e.currentTarget, it.id)}><${Ic} n="more" s="s" /></button>${wp >= 200 ? html`<button type="button" class="ibtn" style="width:30px;height:30px" aria-label=${'Nascondi ' + def.title} onClick=${() => hide(it.id)}><${Ic} n="x" s="s" /></button>` : null}</div>
              <button type="button" class="wresize" aria-label=${'Ridimensiona ' + def.title + ': trascina l’angolo'} onPointerDown=${(e) => startResize(e, it.id)}></button>` : null}
          </div>`;
        })}` : null}
    </div>
    ${edit ? html`<div class="bulk glass-x pop dashbar"><span class="b db-title">Personalizza</span><span class="muted sm db-hint">${U.layout === 'phone' ? 'Trascina dalla maniglia, l’angolo per la misura' : 'Trascina i widget, l’angolo in basso a destra per la misura'}</span><${Btn} icon="plus" onClick=${() => open('addWidget', { cols, onShow: show })}>Aggiungi${hidden.length ? ' (' + hidden.length + ')' : ''}</${Btn}><${Btn} kind="q" icon="undo" onClick=${() => { update((s) => { if (s.dash) delete s.dash[cols]; }); setWork(null); toast('Disposizione predefinita ripristinata'); }}>Ripristina</${Btn}><${Btn} kind="p" onClick=${() => { setEdit(false); toast('Disposizione salvata'); }}>Fine</${Btn}></div>` : null}
  </div>`;
}

function AddWidgetDlg({ cols, onShow }) {
  const layout = getLayout(cols);
  const hidden = layout.filter((x) => x.hidden);
  return html`<${Modal} title="Aggiungi widget" icon="grid" sub=${'Disposizione per ' + ({ 4: 'telefono', 6: 'tablet', 8: 'desktop', 10: 'schermo grande' })[cols] + ' · ' + cols + ' colonne'}>
    ${hidden.length ? html`<div class="g-auto" style="--min:220px;--gap:10px">${hidden.map((x) => { const d = BY[x.id]; return html`<button type="button" class="card col pop" style="padding:14px;gap:10px;font:inherit;color:inherit;text-align:left;cursor:pointer" onClick=${() => { close(); onShow(x.id); }}><div class="row" style="gap:8px"><span class="badge b-acc" style="width:34px;height:34px;padding:0;justify-content:center;border-radius:10px"><${Ic} n=${d.icon} /></span><span class="b grow">${d.title}</span><${Ic} n="plus" cls="acc" /></div><span class="muted sm" style="line-height:1.45">${d.desc}</span><div class="wmini" style=${'--mw:' + Math.min(d.def[8] ? d.def[8][0] : 4, cols) + ';--mh:' + (d.def[8] ? d.def[8][1] : 3)}></div></button>`; })}</div>`
      : html`<div class="col" style="align-items:center;padding:30px;gap:8px;text-align:center"><${Ic} n="checkc" s="xl" cls="c-ok" /><span class="b">Tutti i widget sono già in pagina</span><span class="muted sm">Nascondine uno con la × per ritrovarlo qui.</span></div>`}
  </${Modal}>`;
}

function ReorderProjectsDlg() {
  const ids = S.projectOrder.filter((id) => P(id) && !P(id).archived);
  const moveTo = (from, to) => update((s) => { const a = s.projectOrder.filter((x) => P(x) && !P(x).archived); const [m] = a.splice(from, 1); a.splice(to, 0, m); s.projectOrder = a.concat(s.projectOrder.filter((x) => !a.includes(x))); });
  return html`<${Modal} title="Riordina i progetti" icon="grip" sub="Trascina dalla maniglia: l'ordine vale ovunque con «Mio ordine»." footer=${html`<${Btn} size="lg" kind="p" onClick=${() => { close(); U.ovf.sort = 'manual'; toast('Ordine dei progetti salvato'); }}>Fine</${Btn}>`}>
    <${Sortable} cls="card list gi" items=${ids} keyOf=${(id) => id} onMove=${moveTo} render=${(id, i, handle) => { const p = P(id); return html`<div class="item" style="cursor:default"><button type="button" ...${handle} aria-label=${'Sposta ' + p.name}><${Ic} n="grip" /></button><${PT} p=${p} s="s" /><span class="b grow">${p.name}</span></div>`; }} />
  </${Modal}>`;
}

export const DASH_DLGS = { addWidget: AddWidgetDlg, reorderProjects: ReorderProjectsDlg };

// ---------- pagine che usano la griglia ----------
import { Screen } from './screen.js?v=70';
import { Empty } from './ui.js?v=70';
import { PhoneBanners } from './s-overview.js?v=70';

export function OverviewDash() {
  const [edit, setEdit] = useState(false);
  if (U.scen.empty) {
    return html`<${Screen} title="Panoramica"><div class="card"><${Empty} icon="folder" title="Nessun progetto seguito" body="Scegli i repository da seguire nelle impostazioni: per ognuno Orbital crea un progetto con la sua board." action=${html`<${Btn} kind="p" icon="plus" onClick=${() => go('impostazioni-repository')}>Aggiungi repository</${Btn}>`} /></div></${Screen}>`;
  }
  return html`<${Screen} title="Panoramica" sub=${edit ? 'Sposta, ridimensiona e nascondi i widget: la disposizione vale per questa larghezza di schermo.' : null}
    actions=${html`${edit ? null : html`<${Btn} icon="plus" onClick=${() => go('impostazioni-repository')}>Aggiungi repository</${Btn}>`}<${Btn} kind=${edit ? 'p' : ''} icon=${edit ? 'check' : 'grid'} onClick=${() => { setEdit(!edit); if (edit) toast('Disposizione salvata'); }}>${edit ? 'Fine' : 'Personalizza'}</${Btn}>`}>
    <${Dashboard} edit=${edit} setEdit=${setEdit} />
  </${Screen}>`;
}

export function TodayDash() {
  const [edit, setEdit] = useState(false);
  return html`<${Screen} tabRoot=${true} title="Oggi" sub="Lunedì 10 novembre"
    right=${html`<${IB} icon=${edit ? 'check' : 'grid'} label=${edit ? 'Fine' : 'Personalizza la pagina'} lg=${true} q=${false} cls=${edit ? 'on-acc' : ''} onClick=${() => { setEdit(!edit); if (edit) toast('Disposizione salvata'); }} /><${IB} icon="mic" label="Nuovo task a voce" lg=${true} q=${false} onClick=${() => open('voice', {})} /><button type="button" class="av" style="width:44px;height:44px;border:0;cursor:pointer;font-size:14px" aria-label="Account e impostazioni" onClick=${() => go('altro')}>${S.account.initials}</button>`}>
    ${U.scen.offline || U.scen.update || U.scen.syncFailed ? html`<${PhoneBanners} />` : null}
    ${U.scen.empty ? html`<div class="card"><${Empty} icon="folder" title="Nessun progetto seguito" body="Scegli i repository da seguire." action=${html`<${Btn} kind="p" onClick=${() => go('impostazioni-repository')}>Aggiungi repository</${Btn}>`} /></div>` : html`<${Dashboard} edit=${edit} setEdit=${setEdit} />`}
    ${edit ? null : html`<div class="card inset list">${[['bot', 'Dependabot', 'dependabot', openPrs().length], ['play', 'Actions', 'actions', failedRuns().length], ['issue', 'Issue', 'issue', U.scen.allGood ? 0 : S.issues.length], ['bell', 'Notifiche', 'notifiche', unread()]].map(([i, l, r, n]) => html`<button type="button" class="item" onClick=${() => go(r)}><${Ic} n=${i} cls="acc" /><span class="grow">${l}</span>${n ? html`<span class="badge">${n}</span>` : null}<${Ic} n="right" s="s" cls="muted" /></button>`)}</div>`}
  </${Screen}>`;
}
