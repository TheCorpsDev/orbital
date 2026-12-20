// Panoramica (desktop/tablet), Oggi e Progetti (telefono), merge in blocco, filtri.
import { html, useState } from './lib.js?v=70';
import { S, U, update, emit, go, open, close, toast, syncAll, projects, P, pc, projectCi, openPrs, readyPrs, failedRuns, unread, mergePrs, CI, KIND, tagOf, T } from './store.js?v=70';
import { Ic, PT, Btn, IB, Badge, CiBadge, KindBadge, Seg, Switch, Check, Bars, Ring, Empty, Modal, Dropdown } from './ui.js?v=70';
import { Screen, Section, isPhone } from './screen.js?v=70';

if (!U.ovf) U.ovf = { tags: [], ci: 'all', withUpdates: false, sort: 'manual', q: '' };
const SORTS = [['manual', 'Mio ordine'], ['urgent', 'Più urgenti'], ['activity', 'Ultima attività'], ['name', 'Nome'], ['prs', 'Più PR aperte']];

export function projStats(p) {
  const prs = openPrs().filter((r) => r.proj === p.id);
  return {
    prs: prs.length, ready: prs.filter((r) => r.ci === 'ok' && r.kind !== 'major').length,
    issues: U.scen.allGood ? 0 : S.issues.filter((i) => i.proj === p.id).length,
    tasks: S.tasks.filter((t) => t.owner[0] === 'p' && t.owner[1] === p.id && !['done', 'released'].includes(t.cat)).length,
    ci: projectCi(p),
  };
}

export function filteredProjects() {
  const f = U.ovf;
  if (U.scen.empty) return [];
  let list = projects().map((p) => Object.assign({}, p, { st: projStats(p) }));
  if (f.tags.length) list = list.filter((p) => p.tags.some((t) => f.tags.includes(t)));
  if (f.ci !== 'all') list = list.filter((p) => p.st.ci === f.ci);
  if (f.withUpdates) list = list.filter((p) => p.st.prs > 0);
  if (f.q) list = list.filter((p) => p.name.toLowerCase().includes(f.q.toLowerCase()));
  const urg = (p) => (p.st.ci === 'fail' ? 100 : 0) + p.st.prs * 3 + p.st.issues;
  if (f.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
  if (f.sort === 'prs') list.sort((a, b) => b.st.prs - a.st.prs);
  if (f.sort === 'urgent') list.sort((a, b) => urg(b) - urg(a));
  if (f.sort === 'activity') list.sort((a, b) => ['adesso', '12 min fa', '1 h fa', '2 h fa', '3 h fa', 'ieri'].indexOf(a.updated) - ['adesso', '12 min fa', '1 h fa', '2 h fa', '3 h fa', 'ieri'].indexOf(b.updated));
  return list;
}
const activeFilters = () => U.ovf.tags.length + (U.ovf.ci !== 'all' ? 1 : 0) + (U.ovf.withUpdates ? 1 : 0);
const resetFilters = () => { U.ovf = { tags: [], ci: 'all', withUpdates: false, sort: U.ovf.sort, q: '' }; emit(); };

function TagBar() {
  const f = U.ovf;
  const toggle = (id) => { f.tags = f.tags.includes(id) ? f.tags.filter((x) => x !== id) : f.tags.concat(id); emit(); };
  return html`<div class=${isPhone() ? 'hscroll' : 'row wrap'} style="gap:6px">
    <button type="button" class=${'chip' + (!f.tags.length ? ' on' : '')} onClick=${() => { f.tags = []; emit(); }}>Tutti</button>
    ${S.tags.map((t) => html`<button type="button" class=${'chip' + (f.tags.includes(t.id) ? ' on' : '')} aria-pressed=${f.tags.includes(t.id)} onClick=${() => toggle(t.id)}><span class=${'dot d-' + t.color}></span>${t.name}</button>`)}
    ${isPhone() ? null : html`<button type="button" class="chip" onClick=${() => open('tagEdit', {})}><${Ic} n="plus" s="s" />Nuovo tag</button>`}
  </div>`;
}

function ProjectCard({ p }) {
  const st = p.st;
  return html`<button type="button" class="card pcard" onClick=${() => go('progetto-' + p.id)}>
    <div class="row" style="gap:12px"><${PT} p=${p} s="l" /><div class="col grow"><span class="md ellipsis">${p.name}</span><span class="muted sm ellipsis">${p.tags.map((t) => tagOf(t) && tagOf(t).name).join(' · ') || 'Senza tag'} · ${p.lang}</span></div><${CiBadge} ci=${st.ci} /></div>
    <div class="row" style="gap:8px"><div class="stat"><span class="lg num">${st.prs}</span><span class="muted xs">Dependabot</span></div><div class="stat"><span class="lg num">${st.issues}</span><span class="muted xs">Issue</span></div><div class="stat"><span class="lg num">${st.tasks}</span><span class="muted xs">Task aperti</span></div></div>
    <div class="row between"><${Bars} s=${U.scen.allGood ? 'ooooooooooo' : p.bars} /><span class="muted xs">aggiornato ${p.updated}</span></div>
  </button>`;
}

function ReorderList() {
  const [drag, setDrag] = useState(null);
  const ids = S.projectOrder.filter((id) => P(id) && !P(id).archived);
  const move = (id, d) => update((s) => { const a = s.projectOrder; const i = a.indexOf(id); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; });
  return html`<div class="col" style="gap:10px">
    <div class="banner" style="background:var(--accent-soft);color:var(--accent-text)"><${Ic} n="grip" s="s" /><span class="grow">Trascina dalla maniglia o usa le frecce: l'ordine vale in Panoramica con «Mio ordine».</span><${Btn} kind="p" size="sm" onClick=${() => { U.reorder = false; U.ovf.sort = 'manual'; emit(); toast('Ordine dei progetti salvato'); }}>Fine</${Btn}></div>
    <div class="card list gi">${ids.map((id, i) => { const p = P(id); return html`<div class=${'item' + (drag === id ? ' dragging' : '')} draggable="true" onDragStart=${() => setDrag(id)} onDragEnd=${() => setDrag(null)} onDragOver=${(e) => e.preventDefault()} onDrop=${() => { if (!drag || drag === id) return; update((s) => { const a = s.projectOrder.filter((x) => x !== drag); a.splice(a.indexOf(id), 0, drag); s.projectOrder = a; }); setDrag(null); }} style="cursor:grab">
      <${Ic} n="grip" cls="muted" /><${PT} p=${p} s="s" /><span class="b grow">${p.name}</span>
      <button type="button" class="kbtn" aria-label=${'Sposta su ' + p.name} disabled=${i === 0} onClick=${() => move(id, -1)}><${Ic} n="up" s="s" /></button>
      <button type="button" class="kbtn" aria-label=${'Sposta giù ' + p.name} disabled=${i === ids.length - 1} onClick=${() => move(id, 1)}><${Ic} n="down" s="s" /></button></div>`; })}</div>
  </div>`;
}

export function NotifRow({ n, compact }) {
  const k = { fail: ['b-fail', 'xc'], major: ['b-major', 'alert'], ok: ['b-ok', 'merge'], info: ['b-info', 'issue'] }[n.kind];
  const openN = () => { update(() => { n.unread = false; }); const [t, v] = n.to; go(t === 'run' ? 'run-' + v : t === 'pr' ? 'pr-' + v : v); };
  return html`<button type="button" class="item" onClick=${openN} style=${compact ? '' : 'align-items:flex-start;padding:14px 16px'}>
    <span class=${'badge ' + k[0]} style="width:32px;height:32px;padding:0;justify-content:center;border-radius:10px;flex:none"><${Ic} n=${k[1]} /></span>
    <div class="col grow" style="gap:2px;min-width:0"><span class=${'ellipsis' + (n.unread ? ' b' : '')}>${n.title}</span><span class="muted sm ellipsis">${n.body}</span></div>
    <span class="muted xs none">${n.when}</span>${n.unread ? html`<span class="dot d-acc"></span>` : null}
  </button>`;
}

export function Overview() {
  const [view, setView] = useState(S.prefs.projectView);
  const list = filteredProjects();
  const ready = readyPrs(); const failed = failedRuns(); const majors = openPrs().filter((r) => r.kind === 'major');
  const doing = S.tasks.filter((t) => t.cat === 'in_progress');
  const todo = ready.length + failed.length + majors.length;
  const allGood = !todo;
  const sortLabel = SORTS.find((s) => s[0] === U.ovf.sort)[1];
  if (U.scen.empty) {
    return html`<${Screen} title="Panoramica"><div class="card"><${Empty} icon="folder" title="Nessun progetto seguito" body="Scegli i repository da seguire nelle impostazioni: per ognuno Orbital crea un progetto con la sua board." action=${html`<${Btn} kind="p" icon="plus" onClick=${() => go('impostazioni-repository')}>Aggiungi repository</${Btn}>`} /></div></${Screen}>`;
  }
  return html`<${Screen}
    titleEl=${html`<span class="muted md" style="font-weight:560">Lunedì 10 novembre · ultima sincronizzazione ${U.syncing ? 'in corso…' : '2 min fa'}</span><h1 class="xl">${allGood ? 'Tutto in ordine' : `Buongiorno, ci sono ${todo} cose da sistemare`}</h1>`}
    actions=${html`<${Btn} icon="grip" onClick=${() => { U.reorder = !U.reorder; emit(); }}>Riordina</${Btn}><${Btn} icon="plus" onClick=${() => go('impostazioni-repository')}>Aggiungi repository</${Btn}>`}>
    ${allGood ? html`<div class="card row pop" style="padding:20px;gap:16px"><${Ring} p=${100}><${Ic} n="check" /></${Ring}><div class="col"><span class="md">Tutto in ordine</span><span class="muted">Nessuna PR in attesa e nessuna CI rotta.</span></div></div>` : html`<div class="kpis">
      <button type="button" class=${'kpi card' + (ready.length ? ' halo' : '')} onClick=${() => (ready.length ? open('merge', {}) : go('dependabot'))}><div class="row between"><${Badge} c="b-ok" icon="merge">Pronte</${Badge}><${Ic} n="right" s="s" cls="muted" /></div><div class="row" style="gap:8px;align-items:baseline"><span class="xl num count" style=${'--n:' + ready.length}></span><span class="t2">PR pronte al merge</span></div><span class="acc sm b">${ready.length ? 'Mergia tutte →' : 'Niente da mergiare'}</span></button>
      <button type="button" class="kpi card" onClick=${() => { U.runF = 'fail'; go('actions'); }}><div class="row between"><${Badge} c="b-fail" icon="xc">CI</${Badge}><${Ic} n="right" s="s" cls="muted" /></div><div class="row" style="gap:8px;align-items:baseline"><span class="xl num count" style=${'--n:' + failed.length}></span><span class="t2">workflow falliti</span></div><span class="c-fail sm b ellipsis">${[...new Set(failed.map((r) => P(r.proj).name))].join(', ') || 'nessuno'}</span></button>
      <button type="button" class="kpi card" onClick=${() => { U.depF = { type: 'major' }; go('dependabot'); }}><div class="row between"><${Badge} c="b-major" icon="alert">Major</${Badge}><${Ic} n="right" s="s" cls="muted" /></div><div class="row" style="gap:8px;align-items:baseline"><span class="xl num count" style=${'--n:' + majors.length}></span><span class="t2">major da valutare</span></div><span class="muted sm ellipsis">${majors.map((r) => r.pkg + ' ' + r.to.split('.')[0]).join(', ')}</span></button>
      <button type="button" class="kpi card" onClick=${() => go('board')}><div class="row between"><${Badge} c="b-acc" icon="board">Task</${Badge}><${Ic} n="right" s="s" cls="muted" /></div><div class="row" style="gap:8px;align-items:baseline"><span class="xl num count" style=${'--n:' + doing.length}></span><span class="t2">task in corso</span></div><div class="prog"><i style=${'width:' + Math.round((S.tasks.filter((t) => ['done', 'released'].includes(t.cat)).length / S.tasks.length) * 100) + '%'}></i></div></button>
    </div>`}
    <div class="ov">
      <div class="col" style="gap:14px;min-width:0">
        <div class="row between wrap" style="gap:10px">
          <div class="row" style="gap:10px"><h2 class="lg">Progetti</h2><span class="muted mono">${list.length} su ${projects().length}</span></div>
          <div class="row wrap" style="gap:6px">
            <button type="button" class="chip" onClick=${() => open('filters', {})}><${Ic} n="filter" s="s" />Altri filtri${activeFilters() ? html` <span class="badge b-acc" style="height:18px;padding:0 6px">${activeFilters()}</span>` : null}</button>
            <${Dropdown} icon="sort" label=${sortLabel} items=${SORTS.map(([v, l]) => ({ label: l, on: U.ovf.sort === v, onSelect: () => { U.ovf.sort = v; } }))} />
            <${Seg} value=${view} label="Vista" onChange=${(v) => { setView(v); }} options=${[['grid', html`<${Ic} n="grid" s="s" />`], ['list', html`<${Ic} n="list" s="s" />`]]} />
          </div>
        </div>
        <${TagBar} />
        ${U.reorder ? html`<${ReorderList} />` : !list.length ? html`<div class="card"><${Empty} icon="filter" title="Nessun progetto corrisponde ai filtri" action=${html`<${Btn} onClick=${resetFilters}>Azzera filtri</${Btn}>`} /></div>`
          : view === 'grid' ? html`<div class="g-auto" style="--min:290px;--gap:14px">${list.map((p) => html`<${ProjectCard} p=${p} key=${p.id} />`)}</div>`
          : html`<div class="card tbox"><table class="tbl"><thead><tr><th>Progetto</th><th>CI</th><th>Dependabot</th><th>Issue</th><th>Task</th><th>Ultime Actions</th><th>Aggiornato</th><th></th></tr></thead><tbody>
            ${list.map((p) => html`<tr class="click" onClick=${() => go('progetto-' + p.id)}><td><div class="row"><${PT} p=${p} s="s" /><span class="b">${p.name}</span></div></td><td><${CiBadge} ci=${p.st.ci} /></td><td class="mono">${p.st.prs}${p.st.ready ? html` <span class="c-ok sm">(${p.st.ready} pronte)</span>` : null}</td><td class="mono">${p.st.issues}</td><td class="mono">${p.st.tasks}</td><td><${Bars} s=${p.bars} /></td><td class="muted">${p.updated}</td>
              <td style="text-align:right">${p.st.ready ? html`<${Btn} size="sm" kind="ok" onClick=${(e) => { e.stopPropagation(); open('merge', { ids: openPrs().filter((r) => r.proj === p.id && r.ci === 'ok' && r.kind !== 'major').map((r) => r.id) }); }}>Mergia ${p.st.ready}</${Btn}>` : p.st.ci === 'fail' ? html`<${Btn} size="sm" onClick=${(e) => { e.stopPropagation(); const r = S.runs.find((x) => x.proj === p.id && x.ci === 'fail'); go(r ? 'run-' + r.id : 'actions'); }}>Vedi errore</${Btn}>` : html`<${Btn} size="sm" onClick=${(e) => { e.stopPropagation(); go('progetto-' + p.id); }}>Apri</${Btn}>`}</td></tr>`)}
          </tbody></table></div>`}
      </div>
      <div class="col" style="gap:14px">
        <div class="row between"><h2 class="lg">Attività</h2><${Btn} size="sm" kind="q" cls="acc" onClick=${() => go('notifiche')}>Tutte · ${unread()} non lette</${Btn}></div>
        <div class="card list gi">${S.notifications.slice(0, 5).map((n) => html`<${NotifRow} n=${n} compact=${true} key=${n.id} />`)}</div>
        <div class="row between"><h2 class="lg">In corso sulla board</h2><${Btn} size="sm" kind="q" cls="acc" onClick=${() => go('board')}>Board</${Btn}></div>
        <div class="card list gi">${doing.length ? doing.map((t) => html`<button type="button" class="item" onClick=${() => open('task', { id: t.id })}><span class="dot d-warn"></span><span class="grow ellipsis b">${t.title}</span><span class="muted sm mono">${t.checklist.filter((c) => c[1]).length}/${t.checklist.length || 0}</span></button>`) : html`<div class="item muted">Nessun task in corso.</div>`}</div>
      </div>
    </div>
  </${Screen}>`;
}

// ---------- telefono: Oggi ----------
export function Today() {
  const ready = readyPrs(); const failed = failedRuns(); const majors = openPrs().filter((r) => r.kind === 'major');
  const sec = openPrs().filter((r) => r.kind === 'sicurezza');
  const doing = S.tasks.filter((t) => t.cat === 'in_progress');
  const urgent = [
    ...failed.map((r) => ({ k: 'b-fail', i: 'xc', t: (r.branch === 'main' ? 'CI fallita su main' : r.wf + ' fallito') + ' · ' + P(r.proj).name, b: r.wf + ' #' + r.id + ' · ' + r.branch, w: r.when, go: 'run-' + r.id })),
    ...sec.map((r) => ({ k: 'b-fail', i: 'shield', t: 'Sicurezza: ' + r.pkg, b: P(r.proj).name + ' · ' + r.to + ' pronta', w: r.when, go: 'pr-' + r.id })),
    ...majors.map((r) => ({ k: 'b-major', i: 'alert', t: 'Major: ' + r.pkg + ' ' + r.to, b: P(r.proj).name + (r.ci === 'fail' ? ' · CI fallita' : ' · leggi il changelog'), w: r.when, go: 'pr-' + r.id })),
    ...(U.scen.allGood ? [] : S.issues.filter((i) => !i.taskId).slice(0, 2).map((i) => ({ k: 'b-info', i: 'issue', t: 'Issue #' + i.num, b: P(i.proj).name + ' · ' + i.title, w: i.when, go: 'issue' }))),
  ];
  const seen = S.notifications.filter((n) => !n.unread).slice(0, 4);
  const empty = !ready.length && !urgent.length;
  return html`<${Screen} tabRoot=${true} title="Oggi" sub="Lunedì 10 novembre"
    right=${html`<${IB} icon="mic" label="Nuovo task a voce" lg=${true} q=${false} onClick=${() => open('voice', {})} /><button type="button" class="av" style="width:44px;height:44px;border:0;cursor:pointer;font-size:14px" aria-label="Account e impostazioni" onClick=${() => go('altro')}>${S.account.initials}</button>`}>
    ${U.scen.offline || U.scen.update || U.scen.syncFailed ? html`<${PhoneBanners} />` : null}
    ${U.scen.empty ? html`<div class="card"><${Empty} icon="folder" title="Nessun progetto seguito" body="Scegli i repository da seguire." action=${html`<${Btn} kind="p" onClick=${() => go('impostazioni-repository')}>Aggiungi repository</${Btn}>`} /></div>` : null}
    ${ready.length ? html`<button type="button" class="big-act halo" onClick=${() => open('merge', {})}>
      <div class="row" style="gap:8px"><${Ic} n="merge" /><span class="b" style="font-size:13px;opacity:.85;text-transform:uppercase;letter-spacing:.05em">Pronte al merge</span></div>
      <div class="row" style="align-items:baseline;gap:8px"><span class="count" style=${'font-size:44px;font-weight:780;letter-spacing:-.03em;line-height:1;--n:' + ready.length}></span><span style="font-size:17px;opacity:.9">PR con CI verde, patch o minor</span></div>
      <span class="row" style="height:44px;border-radius:99px;background:rgba(255,255,255,.18);justify-content:center;font-weight:700">Mergia tutte</span></button>` : null}
    ${empty && !U.scen.empty ? html`<div class="card row" style="padding:18px;gap:14px"><${Ring} p=${100}><${Ic} n="check" /></${Ring}><div class="col"><span class="md">Tutto in ordine</span><span class="muted sm">Nessuna PR in attesa e nessuna CI rotta.</span></div></div>` : null}
    <div class="row" style="gap:10px">
      <button type="button" class="card col" style="flex:1;padding:14px;gap:4px;font:inherit;color:inherit;text-align:left;cursor:pointer" onClick=${() => { U.runF = 'fail'; go('actions'); }}><span class="c-fail count" style=${'font-size:26px;font-weight:760;--n:' + failed.length}></span><span class="t2 sm">CI rotte</span></button>
      <button type="button" class="card col" style="flex:1;padding:14px;gap:4px;font:inherit;color:inherit;text-align:left;cursor:pointer" onClick=${() => { U.depF = { type: 'major' }; go('dependabot'); }}><span class="c-warn count" style=${'font-size:26px;font-weight:760;--n:' + majors.length}></span><span class="t2 sm">Major</span></button>
      <button type="button" class="card col" style="flex:1;padding:14px;gap:4px;font:inherit;color:inherit;text-align:left;cursor:pointer" onClick=${() => go('board')}><span class="acc count" style=${'font-size:26px;font-weight:760;--n:' + doing.length}></span><span class="t2 sm">Task in corso</span></button>
    </div>
    ${urgent.length ? html`<${Section} title="Da sistemare"><div class="card inset list">${urgent.map((x) => html`<button type="button" class="item" onClick=${() => go(x.go)}><span class=${'badge ' + x.k} style="width:34px;height:34px;padding:0;justify-content:center;border-radius:10px;flex:none"><${Ic} n=${x.i} /></span><div class="col grow" style="min-width:0"><span class="b ellipsis">${x.t}</span><span class="muted sm ellipsis">${x.b}</span></div><span class="muted xs none">${x.w}</span><${Ic} n="right" s="s" cls="muted" /></button>`)}</div></${Section}>` : null}
    <${Section} title="Vai a"><div class="card inset list">
      ${[['bot', 'Dependabot', 'dependabot', openPrs().length], ['play', 'Actions', 'actions', failed.length], ['issue', 'Issue', 'issue', U.scen.allGood ? 0 : S.issues.length], ['bell', 'Notifiche', 'notifiche', unread()]].map(([i, l, r, n]) => html`<button type="button" class="item" onClick=${() => go(r)}><${Ic} n=${i} cls="acc" /><span class="grow">${l}</span>${n ? html`<span class="badge">${n}</span>` : null}<${Ic} n="right" s="s" cls="muted" /></button>`)}
    </div></${Section}>
    ${seen.length ? html`<${Section} title="Già visti"><div class="card inset list">${seen.map((n) => html`<${NotifRow} n=${n} compact=${true} key=${n.id} />`)}</div></${Section}>` : null}
  </${Screen}>`;
}

export function PhoneBanners() {
  return html`<div class="col" style="gap:8px">
    ${U.scen.offline ? html`<div class="banner" style="background:var(--warn-bg);color:var(--warn-fg)"><${Ic} n="wifioff" s="s" /><span class="grow">Sei offline. Dati di 10 minuti fa.</span></div>` : null}
    ${U.scen.update ? html`<div class="banner" style="background:var(--info-bg);color:var(--info-fg)"><span class="grow">Nuova versione disponibile.</span><${Btn} size="sm" kind="p" onClick=${() => { U.scen.update = false; update(); toast('Orbital aggiornata'); }}>Aggiorna</${Btn}></div>` : null}
    ${U.scen.syncFailed ? html`<div class="banner" style="background:var(--fail-bg);color:var(--fail-fg)"><span class="grow">Accesso della GitHub App scaduto.</span><${Btn} size="sm" onClick=${() => { U.scen.syncFailed = false; update(); toast('GitHub App ricollegata'); }}>Ricollega</${Btn}></div>` : null}
  </div>`;
}

// ---------- telefono: Progetti ----------
export function ProjectsList() {
  const list = filteredProjects();
  return html`<${Screen} tabRoot=${true} title="Progetti" right=${html`<${IB} icon="filter" label="Filtri" lg=${true} q=${false} onClick=${() => open('filters', {})} /><${IB} icon="plus" label="Nuovo progetto" lg=${true} q=${false} onClick=${() => go('impostazioni-progetti')} />`}>
    <label class="searchbox" style="height:42px;border-radius:12px;cursor:text"><${Ic} n="search" s="s" /><input class="grow" style="border:0;background:transparent;font:inherit;color:var(--text);outline:none;min-width:0" placeholder="Cerca progetto" aria-label="Cerca progetto" value=${U.ovf.q} onInput=${(e) => { U.ovf.q = e.target.value; emit(); }} /></label>
    <${TagBar} />
    ${U.scen.empty ? html`<div class="card"><${Empty} icon="folder" title="Nessun progetto seguito" action=${html`<${Btn} kind="p" onClick=${() => go('impostazioni-repository')}>Aggiungi repository</${Btn}>`} /></div>`
      : !list.length ? html`<div class="card"><${Empty} icon="filter" title="Nessun progetto corrisponde ai filtri" action=${html`<${Btn} onClick=${resetFilters}>Azzera filtri</${Btn}>`} /></div>`
      : html`<span class="sh">${list.length} progetti · ${SORTS.find((s) => s[0] === U.ovf.sort)[1]}</span><div class="card inset list">${list.map((p) => html`<button type="button" class="item" style="padding:12px 14px" onClick=${() => go('progetto-' + p.id)}><${PT} p=${p} /><div class="col grow" style="gap:3px;min-width:0"><div class="row" style="gap:6px"><span class="b ellipsis">${p.name}</span><span class=${'dot ' + CI[p.st.ci].d}></span></div><span class="muted sm">${p.st.prs} Dependabot · ${p.st.issues} issue · ${p.st.tasks} task</span></div><${Bars} s=${p.bars.slice(-6)} /><${Ic} n="right" s="s" cls="muted" /></button>`)}</div>`}
  </${Screen}>`;
}

// ---------- finestre ----------
export function MergeReadyDlg({ ids }) {
  const base = ids ? S.prs.filter((r) => ids.includes(r.id) && r.state === 'open') : readyPrs();
  const [skip, setSkip] = useState([]);
  const [del, setDel] = useState(true);
  const [busy, setBusy] = useState(-1);
  const chosen = base.filter((r) => !skip.includes(r.id));
  const run = () => {
    setBusy(0);
    chosen.forEach((r, i) => setTimeout(() => setBusy(i + 1), (i + 1) * 180));
    setTimeout(() => { close(); mergePrs(chosen.map((r) => r.id), { deleteBranch: del }); }, chosen.length * 180 + 350);
  };
  return html`<${Modal} title=${'Mergiare ' + chosen.length + ' pull request?'} icon="merge" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" disabled=${!chosen.length || busy >= 0} onClick=${run}>${busy >= 0 ? 'Merge in corso…' : 'Mergia ' + chosen.length + ' PR'}</${Btn}>`}>
    <p class="t2" style="line-height:1.55">Tutte hanno la CI verde e sono patch o minor. Verranno unite con il metodo predefinito di ogni progetto. Togli quelle che vuoi rimandare.</p>
    <div class="card list gi">${base.map((r, i) => { const on = !skip.includes(r.id); const done = busy > chosen.indexOf(r) && chosen.includes(r); return html`<div class=${'item tight' + (done ? ' merged' : '')} style="min-height:48px">
      <${Check} on=${on} label=${'Includi ' + r.pkg} onChange=${() => setSkip(on ? skip.concat(r.id) : skip.filter((x) => x !== r.id))} /><${PT} p=${P(r.proj)} s="s" /><div class="col grow" style="min-width:0"><span class="mono sm b ellipsis">${r.pkg}</span><span class="muted xs">${P(r.proj).name} · #${r.id}</span></div><span class="mono sm muted">${r.from} → ${r.to}</span><${KindBadge} k=${r.kind} /></div>`; })}</div>
    <div class="row between"><span class="t2">Elimina i branch dopo il merge</span><${Switch} on=${del} label="Elimina i branch dopo il merge" onChange=${setDel} /></div>
  </${Modal}>`;
}

export function FiltersDlg() {
  const [f, setF] = useState(Object.assign({}, U.ovf, { tags: U.ovf.tags.slice() }));
  const count = (() => { const prev = U.ovf; U.ovf = f; const n = filteredProjects().length; U.ovf = prev; return n; })();
  return html`<${Modal} title="Filtri" icon="filter" footer=${html`<${Btn} size="lg" onClick=${() => setF({ tags: [], ci: 'all', withUpdates: false, sort: 'manual', q: '' })}>Azzera</${Btn}><${Btn} size="lg" kind="p" onClick=${() => { U.ovf = f; close(); }}>Mostra ${count} progetti</${Btn}>`}>
    <div class="col" style="gap:8px"><span class="label" style="margin:0">Tag</span><div class="row wrap" style="gap:6px">${S.tags.map((t) => html`<button type="button" class=${'chip' + (f.tags.includes(t.id) ? ' on' : '')} onClick=${() => setF(Object.assign({}, f, { tags: f.tags.includes(t.id) ? f.tags.filter((x) => x !== t.id) : f.tags.concat(t.id) }))}><span class=${'dot d-' + t.color}></span>${t.name}</button>`)}</div></div>
    <div class="col" style="gap:8px"><span class="label" style="margin:0">Stato della CI</span><${Seg} full=${true} value=${f.ci} onChange=${(v) => setF(Object.assign({}, f, { ci: v }))} options=${[['all', 'Tutte'], ['fail', 'Fallite'], ['run', 'In corso'], ['ok', 'Verdi']]} /></div>
    <div class="row between"><div class="col"><span class="b">Solo con aggiornamenti</span><span class="muted sm">Progetti con PR di Dependabot aperte</span></div><${Switch} on=${f.withUpdates} label="Solo con aggiornamenti" onChange=${(v) => setF(Object.assign({}, f, { withUpdates: v }))} /></div>
    <div class="col" style="gap:8px"><span class="label" style="margin:0">Ordina per</span><div class="card list gi">${SORTS.map(([v, l]) => html`<button type="button" class="item tight" onClick=${() => setF(Object.assign({}, f, { sort: v }))}><span class="grow">${l}</span>${f.sort === v ? html`<${Ic} n="check" cls="acc" />` : null}</button>`)}</div></div>
  </${Modal}>`;
}
