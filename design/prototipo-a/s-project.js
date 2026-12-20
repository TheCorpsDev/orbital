// Dettaglio progetto con tutte le schede.
import { html, useState, useRef } from './lib.js?v=70';
import { S, U, update, emit, go, open, close, toast, syncAll, P, pc, projectCi, openPrs, mergePrs, rerunRuns, cancelRun, CI, KIND, EVENT, tagOf, role, confirmDialog, colsFor, taskCol, newTaskDraft, CAT_DOT } from './store.js?v=70';
import { Ic, PT, Btn, IB, Badge, CiBadge, KindBadge, PrioBadge, Seg, Tabs, Switch, Bars, Ring, Empty, Dropdown, ColorPick, ColDot } from './ui.js?v=70';
import { Screen, Section, isPhone } from './screen.js?v=70';

const TABS = [['panoramica', 'Panoramica'], ['info', 'Info'], ['pr', 'Pull request'], ['actions', 'Actions'], ['issue', 'Issue'], ['task', 'Task'], ['impostazioni', 'Impostazioni']];

export function Project({ rt }) {
  const p = P(rt.id);
  if (!p) return html`<${Screen} title="Progetto non trovato" backTo="progetti"><${Empty} icon="folder" title="Questo progetto non esiste più" action=${html`<${Btn} onClick=${() => go('panoramica')}>Tutti i progetti</${Btn}>`} /></${Screen}>`;
  const tab = rt.tab;
  const ci = projectCi(p);
  const prs = openPrs().filter((r) => r.proj === p.id);
  const runs = S.runs.filter((r) => r.proj === p.id);
  const issues = U.scen.allGood ? [] : S.issues.filter((i) => i.proj === p.id);
  const tasks = S.tasks.filter((t) => t.owner[0] === 'p' && t.owner[1] === p.id);
  const counts = { pr: prs.length, actions: runs.filter((r) => r.ci === 'fail').length || '', issue: issues.length, task: tasks.filter((t) => !['done', 'released'].includes(t.cat)).length };
  const setTab = (t) => go('progetto-' + p.id + (t === 'panoramica' ? '' : '-' + t));
  const head = html`<div class="row wrap" style="gap:16px">
    <${PT} p=${p} s=${isPhone() ? 'l' : 'xl'} />
    <div class="col grow" style="gap:6px;min-width:0"><div class="row wrap" style="gap:8px"><h1 class="xl">${p.name}</h1><${Badge} c=${CI[ci].b} icon=${CI[ci].i.split(' ')[0]}>CI ${CI[ci].l.toLowerCase()}</${Badge}><${Badge} icon=${p.visibility === 'private' ? 'lock' : 'globe'}>${p.visibility === 'private' ? 'Privato' : 'Pubblico'}</${Badge}></div>
      <span class="muted"><span class="mono">${p.branch}</span> · ultimo deploy ${p.lastDeploy}${p.release ? html` · release <span class="mono">${p.release}</span>` : null}${p.tags.length ? ' · ' + p.tags.map((t) => tagOf(t).name).join(', ') : ''}</span></div>
    <div class="row wrap"><${Btn} icon="sync" cls=${U.syncing ? 'syncing' : ''} onClick=${() => syncAll('Progetto sincronizzato')}>${isPhone() ? '' : 'Sincronizza'}</${Btn}><a class="btn" href=${'https://github.com/' + p.repos[0].name} target="_blank" rel="noopener"><${Ic} n="github" s="s" />${isPhone() ? '' : 'GitHub'}</a><${Btn} kind="p" icon="plus" onClick=${() => open('task', { draft: newTaskDraft({ owner: ['p', p.id] }) })}>Nuovo task</${Btn}></div>
  </div>`;
  const tabsEl = isPhone()
    ? html`<div class="hscroll"><div class="seg">${TABS.map(([v, l]) => html`<button type="button" class=${tab === v ? 'on' : ''} onClick=${() => setTab(v)}>${l}${counts[v] ? html` <span class="mono muted">${counts[v]}</span>` : null}</button>`)}</div></div>`
    : html`<${Tabs} value=${tab} onChange=${setTab} options=${TABS.map(([v, l]) => [v, l, counts[v]])} />`;
  return html`<${Screen} backTo="progetti" backLabel="Progetti" titleEl=${isPhone() ? html`<div style="padding-top:4px">${head}</div>` : head}>
    ${tabsEl}
    <div class="secin" key=${tab}>
    ${tab === 'panoramica' ? html`<${TabOverview} p=${p} prs=${prs} runs=${runs} issues=${issues} tasks=${tasks} ci=${ci} setTab=${setTab} />` : null}
    ${tab === 'info' ? html`<${TabInfo} p=${p} />` : null}
    ${tab === 'pr' ? html`<${TabPrs} p=${p} prs=${prs} />` : null}
    ${tab === 'actions' ? html`<${TabRuns} runs=${runs} />` : null}
    ${tab === 'issue' ? html`<${TabIssues} issues=${issues} />` : null}
    ${tab === 'task' ? html`<${TabTasks} p=${p} tasks=${tasks} />` : null}
    ${tab === 'impostazioni' ? html`<${TabSettings} p=${p} />` : null}
    </div>
  </${Screen}>`;
}

const ListCard = ({ title, cta, onCta, children, empty }) => html`<div class="card col gi"><div class="row between" style="padding:14px 16px 8px"><h3 class="md">${title}</h3>${cta ? html`<${Btn} size="sm" kind="q" cls="acc" onClick=${onCta}>${cta}</${Btn}>` : null}</div><div class="list" style="border-top:1px solid var(--line)">${children && children.length ? children : html`<div class="item muted">${empty || 'Niente da mostrare.'}</div>`}</div></div>`;

function TabOverview({ p, prs, runs, issues, tasks, ci, setTab }) {
  return html`<div class="col" style="gap:18px">
    <div class="kpis">
      <div class="card pad row" style="gap:14px"><${Ring} p=${p.health} c=${p.health >= 90 ? 'var(--ok)' : p.health >= 80 ? 'var(--warn)' : 'var(--fail)'}>${p.health}%</${Ring}><div class="col"><span class="md">Successo CI</span><span class="muted sm">ultimi 30 giorni</span></div></div>
      <div class="card pad col" style="gap:4px"><span class="muted sm">Durata media</span><span class="mono" style="font-size:24px;font-weight:700">3m 48s</span></div>
      <div class="card pad col" style="gap:4px"><span class="muted sm">Avvisi sicurezza</span><span class=${'num ' + (prs.some((r) => r.kind === 'sicurezza') ? 'c-fail' : '')} style="font-size:24px;font-weight:700">${prs.filter((r) => r.kind === 'sicurezza').length}</span></div>
      <div class="card pad col" style="gap:4px"><span class="muted sm">Linguaggio</span><span class="lg">${p.lang}</span></div>
    </div>
    <div class="g-auto" style=${'--min:' + (isPhone() ? '260px' : '400px') + ';--gap:18px'}>
      <${ListCard} title="Pull request aperte" cta="Tutte" onCta=${() => setTab('pr')} empty="Nessuna PR aperta.">${prs.slice(0, 4).map((r) => html`<button type="button" class="item" onClick=${() => go('pr-' + r.id)}><${Ic} n="pr" cls="muted" /><div class="col grow" style="min-width:0"><span class="b ellipsis mono">${r.pkg}</span><span class="muted sm">${r.from} → ${r.to}</span></div><${KindBadge} k=${r.kind} /><${CiBadge} ci=${r.ci} short=${isPhone()} /></button>`)}</${ListCard}>
      <${ListCard} title="Ultime Actions" cta="Tutte" onCta=${() => setTab('actions')} empty="Nessuna esecuzione.">${runs.slice(0, 4).map((r) => html`<button type="button" class="item" onClick=${() => go('run-' + r.id)}><${CiBadge} ci=${r.ci} short=${true} /><div class="col grow" style="min-width:0"><span class="b">${r.wf} <span class="muted mono">#${r.id}</span></span><span class="muted sm mono ellipsis">${r.branch}</span></div><span class="muted sm">${r.when}</span></button>`)}</${ListCard}>
      <${ListCard} title="Task del progetto" cta="Apri la board" onCta=${() => { U.bf = { owners: ['p:' + p.id] }; go('board'); }} empty="Nessun task aperto.">${tasks.filter((t) => !['done', 'released'].includes(t.cat)).slice(0, 4).map((t) => html`<button type="button" class="item" onClick=${() => open('task', { id: t.id })}><${ColDot} col=${taskCol(t)} /><span class="grow ellipsis b">${t.title}</span><${PrioBadge} p=${t.prio} /></button>`)}</${ListCard}>
      <${ListCard} title="Issue aperte" cta="Tutte" onCta=${() => setTab('issue')} empty="Nessuna issue aperta.">${issues.slice(0, 4).map((i) => html`<button type="button" class="item" onClick=${() => setTab('issue')}><${Ic} n="issue" cls="c-ok" /><div class="col grow" style="min-width:0"><span class="b ellipsis">${i.title}</span><span class="muted sm">#${i.num} · ${i.when}</span></div></button>`)}</${ListCard}>
    </div>
  </div>`;
}

function TabInfo({ p }) {
  const [repo, setRepo] = useState(0);
  const [loading, setLoading] = useState(false);
  const refresh = () => { setLoading(true); setTimeout(() => { setLoading(false); toast('Informazioni aggiornate'); }, 1100); };
  return html`<div class="col" style="gap:18px">
    ${p.repos.length > 1 ? html`<${Seg} value=${repo} onChange=${setRepo} options=${p.repos.map((r, i) => [i, r.name.split('/')[1] + ' · ' + role(r.role).name])} />` : null}
    <div class="two">
      <div class="col" style="gap:18px">
        <div class="card pad-l col" style="gap:12px"><div class="row between"><h3 class="md">Informazioni</h3><span class="muted xs">Letto da GitHub ${loading ? 'adesso…' : '2 min fa'}</span></div>
          ${loading ? html`<div class="shimmer skel" style="width:90%"></div><div class="shimmer skel" style="width:60%"></div>` : html`<p class="t2" style="line-height:1.6">${repo ? 'Script di deploy e configurazione del server.' : p.desc || 'Nessuna descrizione su GitHub.'}</p>`}
          <div class="row wrap" style="gap:16px">${[['star', p.stars, 'stelle'], ['fork', p.forks, 'fork'], ['eye', p.watchers, 'osservatori'], ['issue', S.issues.filter((i) => i.proj === p.id).length, 'issue aperte']].map(([i, n, l]) => html`<span class="row t2" style="gap:6px"><${Ic} n=${i} s="s" /><b class="num">${n}</b> ${l}</span>`)}</div></div>
        <div class="card pad-l col" style="gap:12px"><h3 class="md">Linguaggi</h3><div class="langbar">${p.langs.map(([n, v, c]) => html`<span style=${`width:${v}%;background:${c}`} title=${n + ' ' + v + '%'}></span>`)}</div><div class="row wrap" style="gap:14px">${p.langs.map(([n, v, c]) => html`<span class="row sm" style="gap:6px"><span class="dot" style=${'background:' + c}></span>${n} <span class="muted mono">${v}%</span></span>`)}</div></div>
        <div class="card pad-l col" style="gap:12px"><h3 class="md">Contributori · ${p.contributors.length}</h3>${p.contributors.map(([n, c]) => html`<div class="row"><span class=${'av' + (n === 'dependabot' ? ' bot' : '')} style="width:28px;height:28px;font-size:11px">${n.slice(0, 2).toUpperCase()}</span><span class="grow b">${n}</span><span class="muted mono sm">${c} commit</span></div>`)}</div>
      </div>
      <div class="col" style="gap:18px">
        <div class="card list gi">${[['Visibilità', p.visibility === 'private' ? 'Privato' : 'Pubblico'], ['Licenza', p.license || 'Nessuna'], ['Branch predefinito', p.branch], ['Creato il', p.created], ['Ultimo push', p.pushed], ['Dimensione', p.size], ['Ultima release', p.release || 'Nessuna']].map(([k, v]) => html`<div class="item tight"><span class="grow muted">${k}</span><span class="b">${v}</span></div>`)}</div>
        <div class="row wrap" style="gap:8px"><a class="btn grow" href=${'https://github.com/' + p.repos[repo].name} target="_blank" rel="noopener"><${Ic} n="ext" s="s" />Apri su GitHub</a><${Btn} icon="sync" cls=${loading ? 'syncing' : ''} onClick=${refresh}>Rileggi da GitHub</${Btn}></div>
      </div>
    </div>
  </div>`;
}

function PrRow({ r, actions }) {
  return html`<div class="item" style="cursor:default;flex-wrap:wrap"><${Ic} n="pr" cls="muted" /><button type="button" class="col grow" style="appearance:none;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;padding:0;min-width:160px" onClick=${() => go('pr-' + r.id)}><span class="b mono ellipsis">${r.pkg}</span><span class="muted sm">#${r.id} · ${r.from} → ${r.to} · ${r.when}</span></button><${KindBadge} k=${r.kind} /><div class="row" style="gap:6px">${actions}</div></div>`;
}

function TabPrs({ p, prs }) {
  const ready = prs.filter((r) => r.ci === 'ok' && r.kind !== 'major');
  const major = prs.filter((r) => r.kind === 'major' && r.ci !== 'fail');
  const pending = prs.filter((r) => r.ci === 'run');
  const failing = prs.filter((r) => r.ci === 'fail');
  if (!prs.length) return html`<div class="card"><${Empty} icon="merge" title="Nessuna PR aperta" body="Dependabot non ha aggiornamenti in attesa per questo progetto." /></div>`;
  const bucket = (title, hint, list, tone, act, head) => list.length ? html`<div class="card gi"><div class="row wrap" style="padding:14px 16px;gap:10px"><span class=${'dot ' + tone}></span><div class="col grow"><span class="md">${title} · ${list.length}</span><span class="muted sm">${hint}</span></div>${head || null}</div><div class="list" style="border-top:1px solid var(--line)">${list.map((r) => html`<${PrRow} r=${r} actions=${act(r)} />`)}</div></div>` : null;
  const task = (r) => open('task', { draft: newTaskDraft({ owner: ['p', r.proj], title: 'Aggiornare ' + r.pkg + ' a ' + r.to, link: ['pr', r.id], prio: 'medium' }) });
  return html`<div class="col" style="gap:16px">
    ${bucket('Pronte al merge', 'CI verde, patch o minor', ready, 'd-ok', (r) => html`<${Btn} size="sm" onClick=${() => go('pr-' + r.id)}>Changelog</${Btn}><${Btn} size="sm" kind="ok" onClick=${() => mergePrs([r.id])}>Mergia</${Btn}>`, html`<${Btn} size="sm" kind="p" icon="merge" onClick=${() => open('merge', { ids: ready.map((r) => r.id) })}>Mergia tutte (${ready.length})</${Btn}>`)}
    ${bucket('Major da controllare', 'Possibili breaking change: leggi il changelog', major, 'd-warn', (r) => html`<${Btn} size="sm" onClick=${() => go('pr-' + r.id)}>Changelog</${Btn}><${Btn} size="sm" onClick=${() => task(r)}>Crea task</${Btn}><${Btn} size="sm" kind="ok" onClick=${() => confirmDialog({ title: 'Mergiare una major?', body: r.pkg + ' ' + r.to + ' può introdurre breaking change. La CI è verde.', okLabel: 'Mergia comunque', onOk: () => mergePrs([r.id]) })}>Mergia</${Btn}>`)}
    ${bucket('In attesa della CI', 'Test in esecuzione', pending, 'd-warn', (r) => html`<span class="badge b-warn"><${Ic} n="loader" cls="spin" />In corso</span><${Btn} size="sm" onClick=${() => toast('Ti avviso quando la CI finisce')}>Attendi</${Btn}>`)}
    ${bucket('CI fallita', 'Controlla il log o chiedi un rebase', failing, 'd-fail', (r) => html`<${Btn} size="sm" onClick=${() => go('pr-' + r.id)}>Log</${Btn}><${Btn} size="sm" onClick=${() => toast('Rebase richiesto a Dependabot')}>Rebase</${Btn}><${Btn} size="sm" onClick=${() => task(r)}>Crea task</${Btn}>`)}
  </div>`;
}

export function RunRows({ runs, compact }) {
  if (!runs.length) return html`<div class="card"><${Empty} icon="play" title="Nessuna esecuzione" /></div>`;
  return html`<div class="card list gi">${runs.map((r) => html`<div class="item" style="cursor:default;flex-wrap:wrap">
    <${CiBadge} ci=${r.ci} short=${true} />
    <button type="button" class="col grow" style="appearance:none;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;padding:0;min-width:150px" onClick=${() => go('run-' + r.id)}><span class="b">${compact ? '' : P(r.proj).name + ' · '}${r.wf} <span class="muted mono">#${r.id}</span></span><span class="muted sm"><span class="mono">${r.branch}</span> · ${EVENT[r.event]} · ${r.dur} · ${r.when}</span></button>
    <div class="row" style="gap:6px"><${Btn} size="sm" onClick=${() => go('run-' + r.id)}>Log</${Btn}>${r.ci === 'run' ? html`<${Btn} size="sm" onClick=${() => cancelRun(r.id)}>Annulla</${Btn}>` : html`<${Btn} size="sm" onClick=${() => rerunRuns([r.id])}>Riesegui</${Btn}>`}</div>
  </div>`)}</div>`;
}
function TabRuns({ runs }) {
  const [f, setF] = useState('all');
  const list = runs.filter((r) => f === 'all' || r.ci === f);
  return html`<div class="col" style="gap:12px"><${Seg} value=${f} onChange=${setF} options=${[['all', 'Tutte', runs.length], ['fail', 'Fallite', runs.filter((r) => r.ci === 'fail').length], ['run', 'In corso', runs.filter((r) => r.ci === 'run').length], ['ok', 'Riuscite', runs.filter((r) => r.ci === 'ok').length]]} /><${RunRows} runs=${list} compact=${true} /></div>`;
}

export function IssueRows({ issues }) {
  if (!issues.length) return html`<div class="card"><${Empty} icon="issue" title="Nessuna issue aperta." /></div>`;
  return html`<div class="card list gi">${issues.map((i) => html`<div class="item" style="align-items:flex-start;padding:16px 18px;cursor:default;flex-wrap:wrap">
    <${Ic} n="issue" cls="c-ok" style="margin-top:2px" />
    <div class="col grow" style="gap:6px;min-width:200px"><span class="md">${i.title}</span><div class="row wrap muted sm" style="gap:8px"><${PT} p=${P(i.proj)} s="s" style="width:18px;height:18px;font-size:9px;border-radius:5px" /><span>${P(i.proj).name} · #${i.num} · aperta da ${i.author} ${i.when} · ${i.comments} commenti</span>${i.labels.map(([t, c]) => html`<${Badge} c=${c}>${t}</${Badge}>`)}</div>${i.body && !isPhone() ? html`<span class="t2 sm" style="line-height:1.5">${i.body}</span>` : null}</div>
    <div class="row" style="gap:6px">${i.taskId ? html`<button type="button" class="badge b-acc" style="border:0;cursor:pointer;height:30px" onClick=${() => open('task', { id: i.taskId })}><${Ic} n="board" />Task: ${(S.tasks.find((t) => t.id === i.taskId) || {}).title || 'collegato'}</button>` : html`<${Btn} size="sm" icon="plus" onClick=${() => open('task', { draft: newTaskDraft({ owner: ['p', i.proj], title: i.title, desc: i.body, link: ['issue', i.num], type: i.labels.some((l) => l[0] === 'bug') ? 'fix' : 'feature' }) })}>Converti in task</${Btn}>`}<a class="ibtn q" href=${'https://github.com/' + P(i.proj).repos[0].name + '/issues/' + i.num} target="_blank" rel="noopener" aria-label="Apri su GitHub"><${Ic} n="ext" s="s" /></a></div>
  </div>`)}</div>`;
}
const TabIssues = ({ issues }) => html`<${IssueRows} issues=${issues} />`;

function TabTasks({ p, tasks }) {
  const cols = colsFor(['p', p.id]);
  return html`<div class="col" style="gap:14px">
    <div class="row wrap" style="gap:8px"><${Btn} kind="p" icon="plus" onClick=${() => open('task', { draft: newTaskDraft({ owner: ['p', p.id] }) })}>Nuovo task</${Btn}><${Btn} icon="board" onClick=${() => { U.bf = { owners: ['p:' + p.id] }; go('board'); }}>Apri la board</${Btn}>${S.ownCols[p.id] ? html`<${Badge} c="b-acc">Colonne proprie</${Badge}>` : html`<${Badge}>Colonne di base</${Badge}>`}</div>
    ${cols.map((c) => { const ts = tasks.filter((t) => taskCol(t).id === c.id); return html`<div class="card gi"><div class="row" style="padding:12px 16px"><${ColDot} col=${c} /><span class="b grow">${c.name}</span><span class="muted mono sm">${ts.length}</span></div><div class="list" style="border-top:1px solid var(--line)">${ts.length ? ts.map((t) => html`<button type="button" class="item" onClick=${() => open('task', { id: t.id })}><span class="grow b ellipsis">${t.title}</span>${t.checklist.length ? html`<span class="muted sm mono">${t.checklist.filter((x) => x[1]).length}/${t.checklist.length}</span>` : null}<${PrioBadge} p=${t.prio} /></button>`) : html`<div class="item muted sm" style="min-height:40px">Nessun task</div>`}</div></div>`; })}
  </div>`;
}

function TabSettings({ p }) {
  const fileRef = useRef(null);
  const set = (k, v) => { update(() => { p.settings[k] = v; }); toast('Impostazioni del progetto salvate'); };
  const autos = [['autoMerge', 'Auto-merge patch e minor', 'Mergia da solo quando la CI è verde'], ['telegram', 'Avvisi Telegram', 'CI fallita e nuove major'], ['groupDep', 'Raggruppa Dependabot', 'Una PR settimanale per ecosistema'], ['followDeploy', 'Segui il deploy', 'Mostra lo stato del workflow di deploy']];
  const tagItems = S.tags.filter((t) => !p.tags.includes(t.id)).map((t) => ({ label: t.name, dot: 'd-' + t.color, onSelect: () => update(() => { p.tags.push(t.id); }) }));
  return html`<div class="two">
    <div class="col" style="gap:18px">
      <${Section} title="Automazioni del progetto"><div class="card list gi">${autos.map(([k, l, h]) => html`<div class="item" style="cursor:default"><div class="col grow"><span class="b">${l}</span><span class="muted sm">${h}</span></div><${Switch} on=${p.settings[k]} label=${l} onChange=${(v) => set(k, v)} /></div>`)}</div></${Section}>
      <${Section} title="Generale"><div class="card list gi">
        <div class="item" style="cursor:default;flex-wrap:wrap"><span class="b grow">Tag</span><div class="row wrap" style="gap:6px">${p.tags.map((id) => { const t = tagOf(id); return html`<span class="badge" style="height:28px"><span class=${'dot d-' + t.color}></span>${t.name}<button type="button" class="kbtn" style="width:20px;height:20px;border:0;background:none" aria-label=${'Togli il tag ' + t.name} onClick=${() => update(() => { p.tags = p.tags.filter((x) => x !== id); })}><${Ic} n="x" s="s" /></button></span>`; })}${tagItems.length ? html`<${Dropdown} label="Aggiungi tag" icon="tag" items=${tagItems} />` : html`<span class="muted sm">Nessun altro tag disponibile</span>`}</div></div>
        <div class="item" style="cursor:default;flex-wrap:wrap;gap:12px"><span class="b grow">Colore</span><${ColorPick} value=${p.color} label=${'Colore di ' + p.name} onChange=${(c) => { update(() => { p.color = c || 'blue'; }); toast('Colore aggiornato'); }} /></div>
        <div class="item" style="cursor:default;flex-wrap:wrap"><${PT} p=${p} s="l" /><div class="col grow"><span class="b">Logo</span><span class="muted sm">${p.logo ? p.logo : 'PNG, JPG o SVG fino a 2 MB'}</span></div><input type="file" accept="image/*" ref=${fileRef} hidden onChange=${(e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 2 * 1024 * 1024) { toast('Il logo deve pesare al massimo 2 MB', { kind: 'fail' }); return; } update(() => { p.logo = f.name; }); toast('Logo salvato'); }} /><${Btn} size="sm" icon="upload" onClick=${() => fileRef.current.click()}>${p.logo ? 'Sostituisci il logo…' : 'Carica un logo…'}</${Btn}>${p.logo ? html`<${Btn} size="sm" kind="q" onClick=${() => { update(() => { delete p.logo; }); toast('Logo tolto'); }}>Togli</${Btn}>` : null}</div>
        <div class="item" style="cursor:default;flex-wrap:wrap"><span class="b grow">Metodo di merge predefinito</span><${Seg} value=${p.settings.mergeMethod} onChange=${(v) => set('mergeMethod', v)} options=${[['squash', 'Squash'], ['merge', 'Merge commit'], ['rebase', 'Rebase']]} /></div>
        <div class="item" style="cursor:default"><span class="b grow">Workflow di deploy</span><${Dropdown} label=${p.settings.deployWf || 'Nessuno'} items=${['', 'Deploy', 'Deploy production', 'Release', 'CI'].map((w) => ({ label: w || 'Nessuno', on: p.settings.deployWf === w, onSelect: () => set('deployWf', w) }))} /></div>
      </div></${Section}>
    </div>
    <div class="col" style="gap:18px">
      <${Section} title="Repository" action=${html`<${Btn} size="sm" kind="q" cls="acc" onClick=${() => go('impostazioni-progetti')}>Gestisci progetti</${Btn}>`}><div class="card list gi">${p.repos.map((r) => html`<div class="item" style="cursor:default;flex-wrap:wrap"><${Ic} n=${r.private ? 'lock' : 'globe'} s="s" cls="muted" /><span class="mono sm grow ellipsis">${r.name}</span>
        <${Dropdown} label=${role(r.role).name} items=${S.roles.map((x) => ({ label: x.name, on: r.role === x.id, onSelect: () => { update(() => { r.role = x.id; }); toast('Ruolo aggiornato'); } }))} />
        <${Dropdown} chip=${false} cls="btn-sm btn-q" label="Sposta" items=${[{ header: 'Sposta in…' }, ...S.projects.filter((x) => x.id !== p.id).map((x) => ({ label: x.name, onSelect: () => { update(() => { p.repos = p.repos.filter((y) => y !== r); x.repos.push(r); }); toast('Repository spostato in ' + x.name); } })), '-', { label: 'Progetto separato', icon: 'plus', onSelect: () => toast('Creato il progetto ' + r.name.split('/')[1]) }]} /></div>`)}</div></${Section}>
      <${Section} title="Zona pericolosa"><div class="card list gi">
        <div class="item" style="cursor:default;flex-wrap:wrap"><div class="col grow"><span class="b">Archivia progetto</span><span class="muted sm">Non compare più in Panoramica. Puoi ripristinarlo dalle impostazioni.</span></div><${Btn} size="sm" icon="archive" onClick=${() => confirmDialog({ title: 'Archiviare ' + p.name + '?', body: 'Non compare più in Panoramica né nelle notifiche. I task restano.', okLabel: 'Archivia', onOk: () => { update(() => { p.archived = true; }); go('panoramica'); toast('Progetto archiviato: non compare più in Panoramica.', { undo: () => { update(() => { p.archived = false; }); } }); } })}>Archivia</${Btn}></div>
        <div class="item" style="cursor:default;flex-wrap:wrap"><div class="col grow"><span class="b c-fail">Smetti di seguire</span><span class="muted sm">Orbital non sincronizza più i suoi repository.</span></div><${Btn} size="sm" kind="d" onClick=${() => confirmDialog({ title: 'Smettere di seguire ' + p.name + '?', body: 'PR, Actions e issue spariscono da Orbital. Board e task restano in archivio.', okLabel: 'Smetti di seguire', danger: true, onOk: () => { update(() => { p.archived = true; }); go('panoramica'); toast('Non segui più questo progetto.'); } })}>Smetti di seguire</${Btn}></div>
      </div></${Section}>
    </div>
  </div>`;
}

export const ProjectSettingsDlgs = {};
