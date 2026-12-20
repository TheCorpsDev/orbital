// Impostazioni (tutte le sezioni), pagina Altro del telefono, installazione PWA.
import { html, useState, useEffect } from './lib.js?v=70';
import { S, U, update, emit, go, open, close, toast, P, projects, tagOf, role, confirmDialog, syncAll, letter, openPrs, failedRuns, unread, kbd } from './store.js?v=70';
import { Ic, PT, Tile, Btn, IB, Badge, Seg, Switch, Check, Modal, Field, Dropdown, ColorPick, Empty, Sortable } from './ui.js?v=70';
import { Screen, Section, isPhone } from './screen.js?v=70';
import { COLOR_LABEL } from './data.js?v=70';

const SECS = [
  ['repository', 'Repository e GitHub', 'github'], ['progetti', 'Progetti', 'folder'], ['ruoli', 'Ruoli dei repository', 'layers'], ['tag', 'Tag', 'tag'],
  ['notifiche', 'Notifiche', 'bell'], ['aspetto', 'Aspetto', 'sun'], ['account', 'Account e sicurezza', 'shield'], ['agenti', 'Agenti (MCP)', 'key'], ['ia', 'Intelligenza artificiale', 'spark'],
];
const saved = (m) => toast(m || 'Preferenze salvate', { ms: 1600 });
const copyText = (txt, what) => { try { navigator.clipboard.writeText(txt).then(() => toast((what || 'Testo') + ' copiato'), () => toast('Copia non riuscita: seleziona il testo a mano', { kind: 'fail' })); } catch (e) { toast('Copia non riuscita', { kind: 'fail' }); } };
const followed = () => S.projects.flatMap((p) => p.repos.map((r) => r.name));

export function Settings({ rt }) {
  const sec = rt.sec;
  const body = { repository: SecRepository, progetti: SecProjects, ruoli: SecRoles, tag: SecTags, notifiche: SecNotifications, aspetto: SecAppearance, account: SecAccount, agenti: SecAgents, ia: SecAI }[sec];
  if (isPhone()) {
    if (!sec || !body) {
      return html`<${Screen} title="Impostazioni" backTo="altro" backLabel="Altro"><div class="card inset list">${SECS.map(([id, l, i]) => html`<button type="button" class="item" onClick=${() => go('impostazioni-' + id)}><${Ic} n=${i} cls="acc" /><span class="grow">${l}</span><${Ic} n="right" s="s" cls="muted" /></button>`)}</div></${Screen}>`;
    }
    const B = body;
    return html`<${Screen} title=${SECS.find((s) => s[0] === sec)[1]} backTo="impostazioni" backLabel="Impostazioni"><${B} /></${Screen}>`;
  }
  const B = body || SecRepository;
  return html`<${Screen} title="Impostazioni"><div class="set">
    <nav class="card list gi" aria-label="Sezioni">${SECS.map(([id, l, i]) => html`<button type="button" class=${'item tight' + ((sec || 'repository') === id ? ' sel' : '')} aria-current=${(sec || 'repository') === id ? 'page' : null} onClick=${() => go('impostazioni-' + id)}><${Ic} n=${i} cls="muted" /><span class="grow b">${l}</span></button>`)}
      <button type="button" class="item tight c-fail" onClick=${() => confirmDialog({ title: 'Uscire da Orbital?', body: 'Su questo dispositivo dovrai accedere di nuovo con GitHub.', okLabel: 'Esci', onOk: () => { update((s) => { s.authed = false; }); go('accesso'); } })}><${Ic} n="logout" /><span class="grow b">Esci</span></button></nav>
    <div class="col secin" style="gap:18px;min-width:0" key=${sec}><h2 class="lg" style="font-size:22px">${(SECS.find((s) => s[0] === (sec || 'repository')) || SECS[0])[1]}</h2><${B} /></div>
  </div></${Screen}>`;
}

// ---------- Repository e GitHub ----------
function SecRepository() {
  const [q, setQ] = useState('');
  const fol = followed();
  const toggle = (name, on) => {
    update((s) => {
      if (on) { const id = name.split('/')[1].replace(/[^a-z0-9]/g, ''); if (!s.projects.find((p) => p.id === id)) { s.projects.push({ id, name: name.split('/')[1], color: 'gray', tags: [], lang: '—', ci: 'none', updated: 'adesso', bars: 'nnnnnnnnnnn', health: 100, archived: false, desc: '', stars: 0, forks: 0, watchers: 1, license: '', created: 'oggi', pushed: '—', size: '—', release: '', visibility: 'private', branch: 'main', lastDeploy: '—', langs: [['Altro', 100, '#9CA3AF']], contributors: [['thecorps', 1]], repos: [{ name, role: 'r1', private: true }], settings: { autoMerge: false, telegram: false, groupDep: false, followDeploy: false, mergeMethod: 'squash', deployWf: '' } }); s.projectOrder.push(id); } }
      else s.projects.forEach((p) => { p.repos = p.repos.filter((r) => r.name !== name); if (!p.repos.length) p.archived = true; });
    });
    toast(on ? 'Ora segui ' + name + ': progetto creato' : 'Non segui più ' + name);
  };
  const list = S.allRepos.filter(([n]) => n.includes(q.toLowerCase()));
  return html`
    ${U.scen.syncFailed ? html`<div class="card pad row wrap" style="gap:14px;background:var(--fail-bg);border-color:transparent"><${Ic} n="alert" s="l" cls="c-fail" /><div class="col grow"><span class="md c-fail">GitHub App da ricollegare</span><span class="t2 sm">L'accesso della GitHub App è scaduto: Orbital non riesce a sincronizzare.</span></div><${Btn} kind="p" onClick=${() => { U.scen.syncFailed = false; update(); toast('GitHub App ricollegata'); }}>Ricollega</${Btn}></div>`
      : html`<div class="card pad-l row wrap" style="gap:14px"><span class="badge b-ok" style="width:44px;height:44px;padding:0;justify-content:center;border-radius:14px"><${Ic} n="github" s="l" /></span><div class="col grow" style="min-width:200px"><span class="md">GitHub App collegata</span><span class="muted sm">Installata sull'account ${S.account.login} · accesso a ${S.allRepos.length} repository · webhook attivi</span></div><a class="btn" href="https://github.com/settings/installations" target="_blank" rel="noopener"><${Ic} n="ext" s="s" />Gestisci su GitHub</a></div>`}
    <div class="card list gi">
      <div class="item" style="cursor:default;flex-wrap:wrap"><div class="col grow"><span class="b">Sincronizza ogni</span><span class="muted sm">Oltre ai webhook, che aggiornano subito</span></div><${Seg} value=${S.prefs.sync} onChange=${(v) => { update((s) => { s.prefs.sync = v; }); saved('Intervallo di sincronizzazione salvato'); }} options=${[['5', '5 minuti'], ['15', '15 minuti'], ['60', '1 ora']]} /><${Btn} icon="sync" cls=${U.syncing ? 'syncing' : ''} onClick=${() => syncAll('Repository sincronizzati')}>Sincronizza ora</${Btn}></div>
    </div>
    <${Section} title=${'Repository seguiti · ' + fol.length + ' su ' + S.allRepos.length}>
      <label class="searchbox" style="cursor:text;height:40px"><${Ic} n="search" s="s" /><input class="grow" style="border:0;background:transparent;font:inherit;color:var(--text);outline:none;min-width:0" placeholder="Cerca repository…" aria-label="Cerca repository" value=${q} onInput=${(e) => setQ(e.target.value)} /></label>
      <div class="card list gi">${list.map(([n, priv, push]) => { const on = fol.includes(n); const pr = S.projects.find((p) => p.repos.some((r) => r.name === n)); return html`<div class="item" style="cursor:default"><${Ic} n=${priv ? 'lock' : 'globe'} s="s" cls="muted" /><div class="col grow" style="min-width:0"><span class="mono sm b ellipsis">${n}</span><span class="muted xs">${priv ? 'privato' : 'pubblico'} · ultimo push ${push}${pr ? ' · nel progetto ' + pr.name + ' · ' + role(pr.repos.find((r) => r.name === n).role).name : ''}</span></div><${Switch} on=${on} label=${'Segui ' + n} onChange=${(v) => toggle(n, v)} /></div>`; })}</div>
    </${Section}>`;
}

// ---------- Progetti ----------
function SecProjects() {
  const archived = S.projects.filter((p) => p.archived);
  return html`
    <div class="row wrap" style="gap:10px"><p class="t2 grow" style="line-height:1.55;min-width:240px">Un progetto può riunire più repository (per esempio il codice pubblico e il deploy privato): board, task, colore e logo sono condivisi.</p><${Btn} kind="p" icon="plus" onClick=${() => open('newProject', {})}>Nuovo progetto</${Btn}></div>
    ${projects().map((p) => html`<div class="card gi" key=${p.id}>
      <div class="row wrap" style="padding:14px 16px;gap:12px"><${PT} p=${p} /><div class="col grow" style="min-width:140px"><span class="md">${p.name}</span><span class="muted sm">${p.tags.map((t) => tagOf(t).name).join(', ') || 'Nessun tag'} · ${S.tasks.filter((t) => t.owner[1] === p.id).length} task</span></div>
        <${Dropdown} label=${'Colore: ' + COLOR_LABEL[p.color]} items=${Object.keys(COLOR_LABEL).map((c) => ({ label: COLOR_LABEL[c], dot: 'd-' + c, on: p.color === c, onSelect: () => update(() => { p.color = c; }) }))} />
        <${Btn} size="sm" onClick=${() => go('progetto-' + p.id + '-impostazioni')}>Impostazioni</${Btn}>
        <${IB} icon="trash" label=${'Elimina ' + p.name} onClick=${() => (p.repos.length ? toast('Sposta prima i repository in un altro progetto', { kind: 'fail' }) : confirmDialog({ title: 'Eliminare ' + p.name + '?', body: 'Verranno eliminati anche i task del progetto e la sua board.', okLabel: 'Elimina', danger: true, onOk: () => { update((s) => { s.projects = s.projects.filter((x) => x !== p); s.projectOrder = s.projectOrder.filter((x) => x !== p.id); }); toast('Progetto eliminato'); } }))} /></div>
      <div class="list" style="border-top:1px solid var(--line)">${p.repos.length ? p.repos.map((r) => html`<div class="item tight" style="cursor:default;flex-wrap:wrap"><${Ic} n=${r.private ? 'lock' : 'globe'} s="s" cls="muted" /><span class="mono sm grow ellipsis">${r.name}</span>
        <${Dropdown} label=${role(r.role).name} items=${S.roles.map((x) => ({ label: x.name, on: r.role === x.id, onSelect: () => { update(() => { r.role = x.id; }); toast('Ruolo aggiornato'); } }))} />
        <${Dropdown} label="Sposta in…" items=${[...S.projects.filter((x) => x !== p && !x.archived).map((x) => ({ label: x.name, onSelect: () => { update(() => { p.repos = p.repos.filter((y) => y !== r); x.repos.push(r); }); toast('Repository spostato'); } })), '-', { label: 'Progetto separato', icon: 'plus', onSelect: () => { update((s) => { const id = r.name.split('/')[1].replace(/[^a-z0-9]/g, ''); p.repos = p.repos.filter((y) => y !== r); s.projects.push(Object.assign(JSON.parse(JSON.stringify(p)), { id, name: r.name.split('/')[1], repos: [r], tags: [] })); s.projectOrder.push(id); }); toast('Progetto creato'); } }]} /></div>`) : html`<div class="item muted sm">Nessun repository: spostane uno qui da un altro progetto.</div>`}</div>
    </div>`)}
    ${archived.length ? html`<${Section} title="Archiviati"><div class="card list gi">${archived.map((p) => html`<div class="item" style="cursor:default"><${PT} p=${p} s="s" /><span class="grow muted">${p.name}</span><${Btn} size="sm" icon="undo" onClick=${() => { update(() => { p.archived = false; }); toast('Progetto ripristinato'); }}>Ripristina</${Btn}></div>`)}</div></${Section}>` : null}`;
}

function NewProjectDlg() {
  const [name, setName] = useState(''); const [repos, setRepos] = useState([]); const [tags, setTags] = useState([]);
  const avail = followed();
  return html`<${Modal} title="Nuovo progetto" icon="folder" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" disabled=${!name.trim() || !repos.length} onClick=${() => { const id = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'p' + Date.now(); update((s) => { const moved = []; s.projects.forEach((p) => { p.repos = p.repos.filter((r) => { if (repos.includes(r.name)) { moved.push(r); return false; } return true; }); if (!p.repos.length) p.archived = true; }); s.projects.push({ id, name: name.trim(), color: 'blue', tags, lang: '—', ci: 'ok', updated: 'adesso', bars: 'ooooooooooo', health: 100, archived: false, desc: '', stars: 0, forks: 0, watchers: 1, license: '', created: 'oggi', pushed: 'adesso', size: '—', release: '', visibility: 'private', branch: 'main', lastDeploy: '—', langs: [['Altro', 100, '#9CA3AF']], contributors: [['thecorps', 1]], repos: moved, settings: { autoMerge: false, telegram: false, groupDep: false, followDeploy: false, mergeMethod: 'squash', deployWf: '' } }); s.projectOrder.push(id); }); close(); toast('Progetto creato'); }}>Crea progetto</${Btn}>`}>
    <p class="t2 sm" style="line-height:1.5">Un progetto può riunire più repository: board, task, colore e logo sono condivisi.</p>
    <${Field} id="np-name" label="Nome del progetto"><input id="np-name" class="field" placeholder="es. Worth Split" value=${name} onInput=${(e) => setName(e.target.value)} /></${Field}>
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Repository da includere</span><div class="card list gi" style="max-height:240px;overflow:auto">${avail.map((n) => html`<button type="button" class="item tight" onClick=${() => setRepos(repos.includes(n) ? repos.filter((x) => x !== n) : repos.concat(n))}><${Check} on=${repos.includes(n)} label=${n} onChange=${() => setRepos(repos.includes(n) ? repos.filter((x) => x !== n) : repos.concat(n))} /><span class="mono sm grow">${n}</span></button>`)}</div><span class="muted sm">I repository scelti escono dal loro progetto attuale.</span></div>
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Tag</span><div class="row wrap" style="gap:6px">${S.tags.map((t) => html`<button type="button" class=${'chip' + (tags.includes(t.id) ? ' on' : '')} onClick=${() => setTags(tags.includes(t.id) ? tags.filter((x) => x !== t.id) : tags.concat(t.id))}><span class=${'dot d-' + t.color}></span>${t.name}</button>`)}</div></div>
  </${Modal}>`;
}

// ---------- Elenco di etichette (stesso aspetto per Ruoli e Tag) ----------
function LabelManager({ intro, eyebrow, newLabel, onNew, rows, onReorder, note }) {
  return html`
    <div class="row wrap" style="gap:12px;align-items:flex-start"><p class="t2 grow" style="line-height:1.55;min-width:240px;max-width:760px">${intro}</p><${Btn} kind="p" icon="plus" onClick=${onNew}>${newLabel}</${Btn}></div>
    <span class="eyebrow">${eyebrow}</span>
    <${Sortable} cls="card list gi" items=${rows} keyOf=${(r) => r.key} onMove=${(from, to) => onReorder(rows[from].key, rows[to].key)} render=${(r, i, handle) => html`<div class="item lrow" style="cursor:default">
      <button type="button" ...${handle} aria-label=${'Sposta ' + r.title + ': trascina o usa le frecce'} title="Trascina per cambiare l'ordine"><${Ic} n="grip" /></button>
      ${r.lead}
      <div class="col grow" style="min-width:0"><div class="row" style="gap:8px"><span class="b ellipsis">${r.title}</span>${r.badge || null}</div><span class="muted sm ellipsis">${r.sub}</span></div>
      <div class="row lacts" style="gap:6px">
        <${IB} icon="pencil" label=${'Modifica ' + r.title} onClick=${r.onEdit} />
        ${r.onDelete ? html`<${IB} icon="trash" label=${'Elimina ' + r.title} onClick=${r.onDelete} />` : html`<span class="ibtn q" style="opacity:.35;cursor:not-allowed" title=${r.lockHint} aria-label=${r.lockHint}><${Ic} n="lock" /></span>`}
      </div>
    </div>`} />
    ${note ? html`<span class="muted sm">${note}</span>` : null}`;
}
// sposta "from" nella posizione di "to" (prima di lui se arriva dal basso, dopo se arriva dall'alto)
const reorderBy = (arr, fromId, toId) => { const a = arr.slice(); const i = a.findIndex((x) => x.id === fromId); const j = a.findIndex((x) => x.id === toId); if (i < 0 || j < 0) return a; const [m] = a.splice(i, 1); a.splice(j, 0, m); return a; };

// ---------- Ruoli ----------
const roleRepos = (id) => S.projects.flatMap((p) => p.repos.map((r) => Object.assign({ proj: p.name }, r))).filter((r) => r.role === id);
function SecRoles() {
  return html`<${LabelManager}
    intro="Il ruolo dice a cosa serve un repository dentro il suo progetto (codice, deploy, documentazione…). Puoi crearne di tuoi, rinominarli, riordinarli ed eliminarli."
    eyebrow="I tuoi ruoli · l'ordine vale nei menu e nell'elenco dei repository"
    newLabel="Nuovo ruolo" onNew=${() => open('roleEdit', {})}
    onReorder=${(a, b) => update((s) => { s.roles = reorderBy(s.roles, a, b); })}
    note="Il ruolo predefinito non si elimina: il suo repository è quello mostrato per primo nel progetto."
    rows=${S.roles.map((r) => { const repos = roleRepos(r.id); return {
      key: r.id, title: r.name,
      lead: html`<button type="button" class=${'ltile lpick pc-' + (r.color || 'gray')} aria-label=${'Cambia colore e icona di ' + r.name} title="Cambia colore e icona" onClick=${() => open('look', { kind: 'role', id: r.id })}><${Ic} n=${r.icon || 'layers'} s="s" /></button>`,
      badge: r.main ? html`<${Badge} c="b-acc">Predefinito</${Badge}>` : null,
      sub: (r.desc || 'nessuna descrizione') + ' · ' + (repos.length ? repos.length + ' repository: ' + [...new Set(repos.map((x) => x.proj))].join(', ') : 'nessun repository'),
      onEdit: () => open('roleEdit', { id: r.id }),
      onDelete: r.main ? null : () => open('deleteRole', { id: r.id }),
      lockHint: 'Il ruolo predefinito non si elimina',
    }; })} />`;
}
const ROLE_ICONS = ['layers', 'terminal', 'rocket', 'copy', 'server', 'globe', 'box', 'shield', 'tag', 'folder', 'bug', 'zap', 'key', 'star', 'users', 'mail', 'cal', 'image', 'flag', 'spark', 'phone', 'monitor', 'bot', 'play', 'board', 'merge', 'branch', 'lock', 'archive', 'hash', 'eye', 'bell'];
// scelta di colore e icona, condivisa da ruoli e tag (dalla tessera nella riga o dalla finestra di modifica)
function LookPicker({ color, icon, onColor, onIcon }) {
  const [all, setAll] = useState(false);
  const list = all ? ROLE_ICONS : [icon].concat(ROLE_ICONS.filter((i) => i !== icon));
  return html`<div class="col" style="gap:14px">
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Colore</span><${ColorPick} value=${color} label="Colore" onChange=${(v) => onColor(v || 'gray')} /></div>
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Icona</span><div class=${'iconpick' + (all ? ' open' : '')} role="radiogroup" aria-label="Icona">${list.map((i) => html`<button type="button" role="radio" aria-checked=${icon === i} class=${'ltile pc-' + color + (icon === i ? ' on' : ' off')} aria-label=${'Icona ' + i} title=${i} onClick=${() => onIcon(i)}><${Ic} n=${i} s="s" /></button>`)}</div>
      <button type="button" class="btn btn-sm btn-q acc" style="align-self:flex-start" aria-expanded=${all} onClick=${() => setAll(!all)}><${Ic} n=${all ? 'up' : 'down'} s="s" />${all ? 'Mostra meno' : 'Mostra tutte le icone (' + ROLE_ICONS.length + ')'}</button></div>
  </div>`;
}
function LookDlg({ kind, id }) {
  const list = kind === 'role' ? S.roles : S.tags;
  const x = list.find((y) => y.id === id);
  const [color, setColor] = useState(x.color || 'gray'); const [icon, setIcon] = useState(x.icon || (kind === 'role' ? 'layers' : 'tag'));
  return html`<${Modal} title=${'Aspetto di «' + x.name + '»'} icon="image" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" onClick=${() => { update(() => { x.color = color; x.icon = icon; }); close(); toast('Aspetto salvato'); }}>Salva</${Btn}>`}>
    <div class="row" style="gap:12px"><span class=${'ltile pc-' + color} style="width:48px;height:48px;border-radius:14px"><${Ic} n=${icon} /></span><div class="col"><span class="md">${x.name}</span><span class="muted sm">${kind === 'role' ? 'Ruolo dei repository' : 'Tag dei progetti'}</span></div></div>
    <${LookPicker} color=${color} icon=${icon} onColor=${setColor} onIcon=${setIcon} />
  </${Modal}>`;
}
function RoleEditDlg({ id }) {
  const r = id ? S.roles.find((x) => x.id === id) : null;
  const [name, setName] = useState(r ? r.name : ''); const [desc, setDesc] = useState(r ? r.desc || '' : '');
  const [color, setColor] = useState(r ? r.color || 'gray' : 'blue'); const [icon, setIcon] = useState(r ? r.icon || 'layers' : 'layers');
  const dup = S.roles.some((x) => x.name.toLowerCase() === name.trim().toLowerCase() && x.id !== id);
  const repos = r ? roleRepos(r.id) : [];
  const [showRepos, setShowRepos] = useState(false);
  const saveIt = () => { update((s) => { let x = r; if (!x) { x = { id: 'r' + Date.now(), main: false }; s.roles.push(x); } Object.assign(x, { name: name.trim(), desc, color, icon }); }); close(); toast(r ? 'Ruolo salvato' : 'Ruolo creato'); };
  return html`<${Modal} title=${r ? 'Modifica ruolo' : 'Nuovo ruolo'} icon="layers" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" disabled=${!name.trim() || dup} onClick=${saveIt}>${r ? 'Salva ruolo' : 'Crea ruolo'}</${Btn}>`}>
    <${Field} id="rl-name" label="Nome" error=${dup ? 'Esiste già un ruolo con questo nome.' : null}><input id="rl-name" class="field" placeholder="es. Staging" value=${name} onInput=${(e) => setName(e.target.value)} /></${Field}>
    <${LookPicker} color=${color} icon=${icon} onColor=${setColor} onIcon=${setIcon} />
    <${Field} id="rl-desc" label="Descrizione (facoltativa)" hint="Serve solo a te per ricordare a cosa serve il ruolo."><input id="rl-desc" class="field" placeholder="es. Server di prova prima della produzione" value=${desc} onInput=${(e) => setDesc(e.target.value)} /></${Field}>
    ${r ? html`<div class="col" style="gap:6px"><button type="button" class="row" style="appearance:none;border:0;background:none;font:inherit;color:inherit;cursor:pointer;padding:4px 0;gap:8px" aria-expanded=${showRepos} onClick=${() => setShowRepos(!showRepos)}><span class="label grow" style="margin:0;text-align:left">Repository con questo ruolo · ${repos.length}</span><${Ic} n=${showRepos ? 'up' : 'down'} s="s" cls="muted" /></button>${!showRepos ? null : repos.length ? html`<div class="card list gi fade">${repos.map((x) => html`<div class="item tight" style="cursor:default"><${Ic} n=${x.private ? 'lock' : 'globe'} s="s" cls="muted" /><span class="mono sm grow ellipsis">${x.name}</span><span class="muted xs">${x.proj}</span></div>`)}</div>` : html`<span class="muted sm">Nessun repository usa questo ruolo.</span>`}<span class="muted sm">Il ruolo di un repository si cambia da Impostazioni › Progetti.</span></div>` : null}
  </${Modal}>`;
}
function DeleteRoleDlg({ id }) {
  const r = S.roles.find((x) => x.id === id); const repos = S.projects.flatMap((p) => p.repos).filter((x) => x.role === id);
  const [to, setTo] = useState(S.roles.find((x) => x.main).id);
  return html`<${Modal} title=${'Eliminare il ruolo ' + r.name + '?'} icon="trash" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" cls="btn-danger" onClick=${() => { update((s) => { repos.forEach((x) => { x.role = to; }); s.roles = s.roles.filter((x) => x.id !== id); }); close(); toast('Ruolo eliminato'); }}>Elimina</${Btn}>`}>
    ${repos.length ? html`<p class="t2">${repos.length} repository usano questo ruolo: scegli quale ruolo ricevono.</p><div class="col" style="gap:6px"><span class="label" style="margin:0">Sposta i repository su…</span><div class="row wrap" style="gap:6px">${S.roles.filter((x) => x.id !== id).map((x) => html`<button type="button" class=${'chip' + (to === x.id ? ' on' : '')} onClick=${() => setTo(x.id)}>${x.name}</button>`)}</div></div>` : html`<p class="t2">Nessun repository usa questo ruolo.</p>`}
  </${Modal}>`;
}

// ---------- Tag ----------
export function SecTags() {
  return html`<${LabelManager}
    intro="I tag etichettano i progetti (per cliente, tipo, priorità…) e filtrano tutta Orbital. Puoi crearne di tuoi, rinominarli, riordinarli ed eliminarli."
    eyebrow="I tuoi tag · l'ordine vale nella barra dei filtri"
    newLabel="Nuovo tag" onNew=${() => open('tagEdit', {})}
    onReorder=${(a, b) => update((s) => { s.tags = reorderBy(s.tags, a, b); })}
    note="Un progetto può avere più tag. Eliminando un tag i progetti restano: perdono solo quel tag."
    rows=${S.tags.map((t) => { const ps = S.projects.filter((p) => p.tags.includes(t.id)); return {
      key: t.id, title: t.name,
      lead: html`<button type="button" class=${'ltile lpick pc-' + t.color} aria-label=${'Cambia colore e icona di ' + t.name} title="Cambia colore e icona" onClick=${() => open('look', { kind: 'tag', id: t.id })}><${Ic} n=${t.icon || 'tag'} s="s" /></button>`,
      badge: null,
      sub: (t.desc || 'nessuna descrizione') + ' · ' + (ps.length ? (ps.length === 1 ? '1 progetto: ' : ps.length + ' progetti: ') + ps.map((p) => p.name).join(', ') : 'nessun progetto'),
      onEdit: () => open('tagEdit', { id: t.id }),
      onDelete: () => confirmDialog({ title: 'Eliminare il tag ' + t.name + '?', body: 'I progetti restano: perdono solo questo tag.', okLabel: 'Elimina', danger: true, onOk: () => { update((s) => { s.tags = s.tags.filter((x) => x.id !== t.id); s.projects.forEach((p) => { p.tags = p.tags.filter((x) => x !== t.id); }); }); toast('Tag eliminato'); } }),
    }; })} />`;
}
function TagEditDlg({ id }) {
  const t = id ? tagOf(id) : null;
  const [name, setName] = useState(t ? t.name : ''); const [color, setColor] = useState(t ? t.color : 'blue'); const [icon, setIcon] = useState(t ? t.icon || 'tag' : 'tag'); const [desc, setDesc] = useState(t ? t.desc : '');
  const [ps, setPs] = useState(t ? S.projects.filter((p) => p.tags.includes(t.id)).map((p) => p.id) : []);
  const dup = S.tags.some((x) => x.name.toLowerCase() === name.trim().toLowerCase() && x.id !== id);
  const saveIt = () => { update((s) => { let tag = t; if (!tag) { tag = { id: 't' + Date.now(), name: '', color: '', desc: '' }; s.tags.push(tag); } Object.assign(tag, { name: name.trim(), color, icon, desc }); s.projects.forEach((p) => { p.tags = p.tags.filter((x) => x !== tag.id); if (ps.includes(p.id)) p.tags.push(tag.id); }); }); close(); toast(t ? 'Tag salvato' : 'Tag creato'); };
  return html`<${Modal} title=${t ? 'Modifica tag' : 'Nuovo tag'} icon="tag" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" disabled=${!name.trim() || dup} onClick=${saveIt}>${t ? 'Salva tag' : 'Crea tag'}</${Btn}>`}>
    <${Field} id="tg-name" label="Nome" error=${dup ? 'Esiste già un tag con questo nome.' : null}><input id="tg-name" class="field" value=${name} onInput=${(e) => setName(e.target.value)} placeholder="es. Clienti" /></${Field}>
    <${LookPicker} color=${color} icon=${icon} onColor=${setColor} onIcon=${setIcon} />
    <${Field} id="tg-desc" label="Descrizione (facoltativa)" hint="Serve solo a te per ricordare a cosa serve il tag."><input id="tg-desc" class="field" placeholder="es. Lavori per clienti con scadenze" value=${desc} onInput=${(e) => setDesc(e.target.value)} /></${Field}>
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Progetti con questo tag</span><div class="row wrap" style="gap:6px">${projects().map((p) => html`<button type="button" class=${'chip' + (ps.includes(p.id) ? ' on' : '')} aria-pressed=${ps.includes(p.id)} onClick=${() => setPs(ps.includes(p.id) ? ps.filter((x) => x !== p.id) : ps.concat(p.id))}>${p.name}</button>`)}</div><span class="muted sm">Un progetto può avere più tag.</span></div>
  </${Modal}>`;
}

// ---------- Notifiche ----------
function SecNotifications() {
  const pf = S.prefs;
  const set = (k, v, m) => { update((s) => { s.prefs[k] = v; }); saved(m); };
  const EV = [['ci_main', 'CI fallita su main', 'Workflow di main o di deploy'], ['ci_pr', 'CI fallita su una PR', 'Comprese quelle di Dependabot'], ['major', 'Nuova major', 'Aggiornamento con possibili breaking change'], ['ready', 'PR pronte al merge', 'Raccolte in un solo messaggio'], ['issue', 'Nuova issue', 'Aperta da altri utenti']];
  const CH = ['Telegram', 'Push', 'Email'];
  return html`
    <${Section} title="Canali"><div class="card list gi">
      <div class="item" style="cursor:default;flex-wrap:wrap"><span class="badge b-info" style="width:36px;height:36px;padding:0;justify-content:center;border-radius:11px"><${Ic} n="send" /></span><div class="col grow" style="min-width:180px"><span class="b">Telegram</span><span class="muted sm">${pf.telegram === 'connected' ? 'Bot @orbital_avvisi_bot collegato alla chat di ' + S.account.login : 'Non collegato'}</span></div>
        ${pf.telegram === 'connected' ? html`<${Btn} size="sm" icon="send" onClick=${() => toast('Notifica di prova inviata')}>Invia prova</${Btn}><${Btn} size="sm" kind="q" onClick=${() => confirmDialog({ title: 'Scollegare Telegram?', body: 'Non riceverai più avvisi su Telegram finché non lo ricolleghi.', okLabel: 'Scollega', onOk: () => set('telegram', 'off', 'Telegram scollegato') })}>Scollega</${Btn}>` : html`<${Btn} size="sm" kind="p" onClick=${() => open('telegram', {})}>Collega</${Btn}>`}</div>
      <div class="item" style="cursor:default;flex-wrap:wrap"><span class="badge b-acc" style="width:36px;height:36px;padding:0;justify-content:center;border-radius:11px"><${Ic} n="bell" /></span><div class="col grow" style="min-width:180px"><span class="b">Notifiche push</span><span class="muted sm">${pf.push.length ? 'Attive su ' + pf.push.length + ' dispositivi: ' + pf.push.join(', ') : 'Non attive su nessun dispositivo'}</span></div>
        <${Btn} size="sm" kind=${pf.pushHere ? '' : 'p'} onClick=${() => { update((s) => { s.prefs.pushHere = !pf.pushHere; s.prefs.push = pf.pushHere ? pf.push.filter((d) => d !== 'MacBook') : pf.push.concat('MacBook'); }); toast(pf.pushHere ? 'Notifiche push attivate' : 'Notifiche push disattivate'); }}>${pf.pushHere ? 'Disattiva su questo dispositivo' : 'Attiva su questo dispositivo'}</${Btn}></div>
      <div class="item" style="cursor:default;flex-wrap:wrap"><span class="badge" style="width:36px;height:36px;padding:0;justify-content:center;border-radius:11px"><${Ic} n="mail" /></span><div class="col grow" style="min-width:180px"><span class="b">Email di riepilogo</span><span class="muted sm">Da orbital@esempio.it tramite Mailgun</span></div><${Seg} value=${pf.email} onChange=${(v) => set('email', v)} options=${[['never', 'Mai'], ['daily', 'Giorno alle 8:00'], ['weekly', 'Lunedì alle 8:00']]} /></div>
    </div></${Section}>
    <${Section} title="Eventi"><div class="card tbox"><table class="tbl"><thead><tr><th>Evento</th>${CH.map((c) => html`<th style="text-align:center">${c}</th>`)}</tr></thead><tbody>${EV.map(([k, l, h]) => html`<tr><td><span class="b">${l}</span><br /><span class="muted sm">${h}</span></td>${CH.map((c, i) => html`<td style="text-align:center"><${Switch} on=${pf.events[k][i]} label=${l + ' via ' + c} onChange=${(v) => { update(() => { pf.events[k][i] = v; }); saved(); }} /></td>`)}</tr>`)}</tbody></table></div></${Section}>
    <${Section} title="Ore di silenzio"><div class="card list gi"><div class="item" style="cursor:default;flex-wrap:wrap"><div class="col grow" style="min-width:200px"><span class="b">Ore di silenzio</span><span class="muted sm">Le notifiche arrivano lo stesso in app, ma senza suono</span></div><${Switch} on=${pf.quiet} label="Ore di silenzio" onChange=${(v) => set('quiet', v)} /></div>
      ${pf.quiet ? html`<div class="item" style="cursor:default;flex-wrap:wrap;gap:10px"><label class="muted sm" for="q-from">Dalle</label><input id="q-from" type="time" class="field" style="width:130px" value=${pf.quietFrom} onChange=${(e) => set('quietFrom', e.target.value)} /><label class="muted sm" for="q-to">alle</label><input id="q-to" type="time" class="field" style="width:130px" value=${pf.quietTo} onChange=${(e) => set('quietTo', e.target.value)} /></div>` : null}</div></${Section}>`;
}
function TelegramDlg() {
  const [step, setStep] = useState(0);
  const code = 'ORB-7K4Q';
  return html`<${Modal} title="Collega Telegram" icon="send" footer=${step < 2 ? html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}>${step === 1 ? html`<${Btn} size="lg" kind="p" onClick=${() => { setStep(2); setTimeout(() => { update((s) => { s.prefs.telegram = 'connected'; }); close(); toast('Telegram collegato'); }, 1300); }}>Ho già inviato il codice</${Btn}>` : null}` : null}>
    ${step === 0 ? html`<p class="t2" style="line-height:1.55">Si apre il bot @orbital_avvisi_bot: premi «Avvia» e il collegamento è automatico (il link vale 15 minuti).</p><a class="btn btn-p btn-lg btn-w" href="https://t.me/" target="_blank" rel="noopener" onClick=${() => setTimeout(() => setStep(1), 400)}><${Ic} n="send" s="s" />Apri Telegram</a><p class="muted sm">In alternativa invia al bot il messaggio <span class="mono b">${code}</span>, poi premi Verifica.</p><${Btn} w=${true} icon="copy" onClick=${() => { copyText(code, 'Codice'); setStep(1); }}>Copia il codice</${Btn}>` : null}
    ${step === 1 ? html`<div class="card pad col" style="gap:8px;align-items:center;text-align:center"><span class="muted sm">Invia a @orbital_avvisi_bot</span><span class="mono" style="font-size:28px;font-weight:700;letter-spacing:.08em">${code}</span><${Btn} size="sm" icon="copy" onClick=${() => copyText(code, 'Codice')}>Copia</${Btn}></div>` : null}
    ${step === 2 ? html`<div class="col" style="align-items:center;gap:10px;padding:20px"><${Ic} n="loader" s="xl" cls="spin acc" /><span>Verifico…</span></div>` : null}
  </${Modal}>`;
}

// ---------- Aspetto ----------
function SecAppearance() {
  const pf = S.prefs;
  const set = (k, v) => { update((s) => { s.prefs[k] = v; }); saved(); };
  return html`
    <div class="card pad-l col" style="gap:16px"><h3 class="md">Tema</h3><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px">
      ${[['light', 'Chiaro', 'linear-gradient(135deg,#F3F5FA,#E3E8F5)'], ['dark', 'Scuro', 'linear-gradient(135deg,#151922,#07090E)'], ['system', isPhone() ? 'Sistema' : 'Come il sistema', 'linear-gradient(135deg,#F3F5FA 50%,#07090E 50%)']].map(([v, l, bg]) => html`<button type="button" class=${'theme-card' + (pf.theme === v ? ' on' : '')} aria-pressed=${pf.theme === v} onClick=${() => set('theme', v)}><div class="mini" style=${'background:' + bg}></div><span class="b">${l}</span></button>`)}
    </div></div>
    <div class="card list gi">
      <div class="item" style="cursor:default;flex-wrap:wrap"><div class="col grow"><span class="b">Densità</span><span class="muted sm">Spaziatura di elenchi e tabelle</span></div><${Seg} value=${pf.density} onChange=${(v) => set('density', v)} options=${[['comfortable', 'Comoda'], ['compact', 'Compatta']]} /></div>
      <div class="item" style="cursor:default;flex-wrap:wrap"><span class="b grow">Pagina iniziale</span><${Dropdown} label=${{ panoramica: 'Panoramica', dependabot: 'Dependabot', board: 'Board' }[pf.startPage]} items=${[['panoramica', 'Panoramica'], ['dependabot', 'Dependabot'], ['board', 'Board']].map(([v, l]) => ({ label: l, on: pf.startPage === v, onSelect: () => set('startPage', v) }))} /></div>
      <div class="item" style="cursor:default;flex-wrap:wrap"><span class="b grow">Vista progetti predefinita</span><${Seg} value=${pf.projectView} onChange=${(v) => set('projectView', v)} options=${[['grid', 'Griglia'], ['list', 'Lista']]} /></div>
      <div class="item" style="cursor:default;flex-wrap:wrap"><span class="b grow">Formato orari</span><${Seg} value=${pf.timeFormat} onChange=${(v) => set('timeFormat', v)} options=${[['relative', 'Relativo (12 min fa)'], ['absolute', 'Assoluto (14:32)']]} /></div>
      <div class="item" style="cursor:default;flex-wrap:wrap"><div class="col grow"><span class="b">Barra laterale</span><span class="muted sm">Anche con il bottone in alto a sinistra o ${kbd('\\')}</span></div><${Seg} value=${pf.sidebar || 'full'} onChange=${(v) => set('sidebar', v)} options=${[['full', 'Completa'], ['rail', 'Solo icone'], ['hidden', 'Nascosta']]} /></div>
      <div class="item" style="cursor:default"><div class="col grow"><span class="b">Riduci trasparenza</span><span class="muted sm">Superfici opache al posto del vetro</span></div><${Switch} on=${pf.reduceGlass} label="Riduci trasparenza" onChange=${(v) => set('reduceGlass', v)} /></div>
    </div>`;
}

// ---------- Account e sicurezza ----------
function SecAccount() {
  const pf = S.prefs;
  return html`
    <div class="card pad-l row wrap" style="gap:14px"><span class="av" style="width:56px;height:56px;font-size:19px">${S.account.initials}</span><div class="col grow"><span class="md" style="font-size:18px">${S.account.login}</span><span class="muted sm">Accesso con GitHub · unico account autorizzato</span></div><a class="btn" href=${'https://github.com/' + S.account.login} target="_blank" rel="noopener"><${Ic} n="github" s="s" />Profilo GitHub</a></div>
    <${Section} title="Sicurezza"><div class="card list gi"><div class="item" style="cursor:default;flex-wrap:wrap"><${Ic} n="shield" cls="acc" /><div class="col grow" style="min-width:180px"><span class="b">Verifica in due passaggi</span><span class="muted sm">App di autenticazione</span></div><${Badge} c=${pf.twofa ? 'b-ok' : ''}>${pf.twofa ? 'Attiva' : 'Non attiva'}</${Badge}><${Btn} size="sm" kind=${pf.twofa ? '' : 'p'} onClick=${() => open(pf.twofa ? 'twofaOff' : 'twofaOn', {})}>${pf.twofa ? 'Disattiva' : 'Attiva'}</${Btn}></div></div></${Section}>
    <${Section} title="Sessioni attive" action=${html`<${Btn} size="sm" kind="d" onClick=${() => confirmDialog({ title: 'Uscire da tutti gli altri dispositivi?', body: 'Ogni dispositivo collegato dovrà accedere di nuovo con GitHub.', okLabel: 'Esci ovunque', danger: true, onOk: () => { update((s) => { s.sessions = s.sessions.filter((x) => x.current); }); toast('Sei uscito dagli altri dispositivi'); } })}>Esci ovunque</${Btn}>`}>
      <span class="muted sm">Ogni dispositivo collegato ha il suo accesso</span>
      <div class="card list gi">${S.sessions.map((x) => html`<div class="item" style="cursor:default"><${Ic} n=${/iPhone/.test(x.device) ? 'phone' : 'monitor'} cls="muted" /><div class="col grow"><span class="b">${x.device}${x.current ? html` <span class="badge b-acc">questo dispositivo</span>` : null}</span><span class="muted sm">${x.where} · ultimo uso ${x.last}</span></div>${x.current ? null : html`<${Btn} size="sm" onClick=${() => { update((s) => { s.sessions = s.sessions.filter((y) => y !== x); }); toast('Sessione chiusa'); }}>Esci</${Btn}>`}</div>`)}</div>
    </${Section}>
    <${Btn} kind="d" icon="logout" onClick=${() => { update((s) => { s.authed = false; }); go('accesso'); }}>Esci da Orbital</${Btn}>`;
}
function OtpInput({ onDone }) {
  const [v, setV] = useState('');
  return html`<input class="field mono" style="font-size:26px;letter-spacing:.4em;text-align:center;height:58px" inputmode="numeric" maxlength="6" placeholder="000000" aria-label="Codice a 6 cifre" value=${v} onInput=${(e) => { const x = e.target.value.replace(/\D/g, '').slice(0, 6); setV(x); onDone(x); }} />`;
}
function QR() {
  const cells = [];
  for (let i = 0; i < 441; i += 1) { const r = Math.floor(i / 21); const c = i % 21; const finder = (r < 7 && c < 7) || (r < 7 && c > 13) || (r > 13 && c < 7); const fon = finder && (r % 6 === 0 || c % 6 === 0 || (r % 20 > 1 && r % 20 < 5 && c % 20 > 1 && c % 20 < 5) || (r > 13 && r < 20 && (r === 14 || r === 20)) ); cells.push(finder ? (fon || ((r === 2 || r === 3 || r === 4 || r === 16 || r === 17 || r === 18) && ((c > 1 && c < 5) || (c > 15 && c < 19)))) : ((r * 7 + c * 13 + r * c) % 3 === 0)); }
  return html`<div class="qr" aria-hidden="true">${cells.map((on) => html`<i class=${on ? '' : 'w'}></i>`)}</div>`;
}
function TwofaOnDlg() {
  const [code, setCode] = useState(''); const [err, setErr] = useState('');
  return html`<${Modal} title="Attiva la verifica in due passaggi" icon="shield" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" disabled=${code.length !== 6} onClick=${() => { if (code === '000000') { setErr('Codice non valido: riprova.'); return; } update((s) => { s.prefs.twofa = true; }); close(); toast('Verifica in due passaggi attivata'); }}>Conferma</${Btn}>`}>
    <p class="t2">Inquadra il codice con l'app di autenticazione, poi inserisci il codice a 6 cifre.</p>
    <div class="row wrap" style="gap:18px;align-items:center"><${QR} /><div class="col" style="gap:6px"><span class="muted sm">Oppure inserisci a mano:</span><span class="mono b">JBSW Y3DP EHPK 3PXP</span><${Btn} size="sm" icon="copy" onClick=${() => copyText('JBSWY3DPEHPK3PXP', 'Chiave')}>Copia</${Btn}></div></div>
    <${OtpInput} onDone=${(x) => { setCode(x); setErr(''); }} />${err ? html`<span class="c-fail sm">${err}</span>` : html`<span class="muted sm">Qualsiasi codice tranne 000000 funziona nel prototipo.</span>`}
  </${Modal}>`;
}
function TwofaOffDlg() {
  const [code, setCode] = useState('');
  return html`<${Modal} title="Disattiva la verifica in due passaggi" icon="shield" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" cls="btn-danger" disabled=${code.length !== 6} onClick=${() => { update((s) => { s.prefs.twofa = false; }); close(); toast('Verifica in due passaggi disattivata'); }}>Disattiva</${Btn}>`}>
    <p class="t2">Inserisci un codice dell'app per disattivare la verifica.</p><${OtpInput} onDone=${setCode} />
  </${Modal}>`;
}

// ---------- Agenti (MCP) ----------
const MCP_URL = 'https://orbital.esempio.it/mcp';
const snippets = (key) => [
  ['Claude Code (terminale)', `claude mcp add --transport http orbital ${MCP_URL} \\\n  --header "Authorization: Bearer ${key}"`],
  ["Codex · chiave nella variabile d'ambiente", `export ORBITAL_MCP_KEY=${key}`],
  ['Codex · ~/.codex/config.toml', `[mcp_servers.orbital]\nurl = "${MCP_URL}"\nbearer_token_env_var = "ORBITAL_MCP_KEY"`],
];
function SecAgents() {
  return html`
    <p class="t2" style="line-height:1.55">Claude Code, Codex e gli altri agenti possono leggere progetti, PR, Actions, issue e board di Orbital e, se la chiave lo permette, gestire i task. Nessun agente può mergiare, rieseguire o cambiare impostazioni.</p>
    <div class="card pad row wrap" style="gap:10px"><div class="col grow" style="min-width:200px"><span class="muted sm">Indirizzo del server MCP</span><span class="mono b">${MCP_URL}</span></div><${Btn} size="sm" icon="copy" onClick=${() => copyText(MCP_URL, 'Indirizzo')}>Copia</${Btn}></div>
    <${Section} title="Chiavi" action=${html`<${Btn} kind="p" icon="plus" onClick=${() => open('agentNew', {})}>Nuova chiave</${Btn}>`}>
      ${S.agentKeys.length ? html`<div class="card list gi">${S.agentKeys.map((k) => html`<div class="item" style="cursor:default;flex-wrap:wrap"><${Ic} n="key" cls="acc" /><div class="col grow" style="min-width:180px"><span class="b">${k.name}</span><span class="muted sm"><span class="mono">orb_…${k.tail}</span> · creata ${k.created} · ${k.lastUsed ? 'usata ' + k.lastUsed : 'mai usata'}</span></div><${Badge} c=${k.perm === 'tasks' ? 'b-acc' : ''}>${k.perm === 'tasks' ? 'Gestisce i task' : 'Solo lettura'}</${Badge}><${Btn} size="sm" kind="d" onClick=${() => confirmDialog({ title: 'Revocare la chiave «' + k.name + '»?', body: "L'agente che la usa perde subito l'accesso a Orbital. Non si può annullare.", okLabel: 'Revoca', danger: true, onOk: () => { update((s) => { s.agentKeys = s.agentKeys.filter((x) => x !== k); }); toast('Chiave revocata'); } })}>Revoca</${Btn}></div>`)}</div>` : html`<div class="card"><${Empty} icon="key" title="Nessuna chiave" body="Creane una per collegare un agente." /></div>`}
    </${Section}>
    <${Section} title="Come collegare un agente"><span class="muted sm">Sostituisci orb_… con la chiave che hai creato. La chiave si mostra completa una sola volta, alla creazione, con i comandi già pronti.</span>
      ${snippets('orb_…').map(([t, c]) => html`<div class="col" style="gap:6px"><div class="row between"><span class="b sm">${t}</span><${Btn} size="sm" kind="q" icon="copy" onClick=${() => copyText(c, 'Comando')}>Copia</${Btn}></div><div class="code">${c}</div></div>`)}
      <span class="muted sm">Ogni chiave può fare fino a 120 chiamate al minuto.</span></${Section}>`;
}
function AgentNewDlg() {
  const [name, setName] = useState(''); const [perm, setPerm] = useState('tasks');
  return html`<${Modal} title="Nuova chiave per un agente" icon="key" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" kind="p" disabled=${!name.trim()} onClick=${() => { const tail = Math.random().toString(36).slice(2, 6); const key = 'orb_' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12) + tail; update((s) => s.agentKeys.unshift({ id: 'k' + Date.now(), name: name.trim(), perm, created: 'adesso', lastUsed: null, tail })); close(); open('agentCreated', { name: name.trim(), key }); }}>Crea chiave</${Btn}>`}>
    <p class="muted sm">Crea una chiave per ogni agente o computer: così puoi revocarne una senza toccare le altre.</p>
    <${Field} id="ak-name" label="Nome"><input id="ak-name" class="field" placeholder="Claude Code sul portatile" value=${name} onInput=${(e) => setName(e.target.value)} /></${Field}>
    <div class="col" style="gap:6px"><span class="label" style="margin:0">Cosa può fare</span><div class="card list gi">${[['tasks', 'Leggere tutto e gestire i task', 'Crea, modifica, sposta ed elimina task e voci della checklist.'], ['read', 'Solo lettura', 'Vede tutto ma non cambia niente, nemmeno i task.']].map(([v, l, h]) => html`<button type="button" class="item" role="radio" aria-checked=${perm === v} onClick=${() => setPerm(v)}><span class=${'check round' + (perm === v ? ' on' : '')}>${perm === v ? html`<${Ic} n="check" s="s" />` : null}</span><div class="col grow"><span class="b">${l}</span><span class="muted sm">${h}</span></div></button>`)}</div></div>
  </${Modal}>`;
}
function AgentCreatedDlg({ name, key }) {
  return html`<${Modal} title=${'Chiave per «' + name + '» creata'} icon="key" wide=${640} footer=${html`<${Btn} size="lg" kind="p" onClick=${close}>Ho copiato la chiave</${Btn}>`}>
    <div class="banner" style="background:var(--warn-bg);color:var(--warn-fg)"><${Ic} n="alert" s="s" /><span class="grow">Copia la chiave ora: dopo aver chiuso la finestra non la vedrai più. Se la perdi, revocala e creane un'altra.</span></div>
    <div class="col" style="gap:6px"><div class="row between"><span class="label" style="margin:0">Chiave</span><${Btn} size="sm" icon="copy" onClick=${() => copyText(key, 'Chiave')}>Copia</${Btn}></div><div class="code" style="white-space:pre-wrap;word-break:break-all">${key}</div></div>
    ${snippets(key).map(([t, c]) => html`<div class="col" style="gap:6px"><div class="row between"><span class="b sm">${t}</span><${Btn} size="sm" kind="q" icon="copy" onClick=${() => copyText(c, 'Comando')}>Copia</${Btn}></div><div class="code">${c}</div></div>`)}
  </${Modal}>`;
}

// ---------- Intelligenza artificiale ----------
function SecAI() {
  const ai = S.prefs.ai;
  const [key, setKey] = useState(''); const [state, setState] = useState(''); const [replace, setReplace] = useState(false);
  const verify = () => {
    setState('checking');
    setTimeout(() => {
      if (!key.trim().startsWith('gsk_')) { setState('bad'); return; }
      update(() => { ai.key = key.trim().slice(-4); ai.verified = 'oggi'; }); setKey(''); setState(''); setReplace(false); toast('Chiave verificata e salvata');
    }, 1200);
  };
  return html`
    <div class="card pad-l col" style="gap:12px"><div class="row" style="gap:12px"><span class="badge b-acc" style="width:40px;height:40px;padding:0;justify-content:center;border-radius:12px"><${Ic} n="mic" /></span><div class="col grow"><span class="md">Assistente vocale</span></div><${Switch} on=${ai.voice} label="Attiva l'assistente vocale" onChange=${(v) => { update(() => { ai.voice = v; }); saved(); }} /></div><p class="t2" style="line-height:1.55">Detta un task dall'app o con un vocale su Telegram: l'AI lo riscrive in italiano corretto e compila i campi. Prima di crearlo ti mostra sempre un riepilogo da confermare.</p></div>
    <${Section} title="Chiave Groq"><span class="muted sm">Ogni utente usa la propria chiave</span>
      ${ai.key && !replace ? html`<div class="card pad row wrap" style="gap:12px"><${Ic} n="checkc" s="l" cls="c-ok" /><div class="col grow" style="min-width:200px"><span class="b">Chiave attiva <span class="mono muted">gsk_…${ai.key}</span></span><span class="muted sm">Verificata il ${ai.verified} · salvata cifrata, non viene più mostrata</span></div><${Btn} size="sm" onClick=${() => setReplace(true)}>Sostituisci</${Btn}><${Btn} size="sm" kind="d" onClick=${() => confirmDialog({ title: 'Togliere la chiave Groq?', body: "La dettatura continuerà a funzionare, ma il testo finirà nella descrizione senza compilare i campi.", okLabel: 'Togli', onOk: () => { update(() => { ai.key = ''; }); toast('Chiave tolta'); } })}>Togli</${Btn}></div>`
        : html`<div class="card pad-l col" style="gap:12px">
          ${[['1', 'Crea un account', html`su <a class="acc b" href="https://console.groq.com" target="_blank" rel="noopener">console.groq.com</a>, senza aggiungere metodi di pagamento`], ['2', 'API Keys → Create API Key', 'e copia la chiave che inizia con gsk_'], ['3', 'Incollala qui sotto:', 'Orbital la prova prima di salvarla']].map(([n, t, b]) => html`<div class="row" style="gap:12px;align-items:flex-start"><span class="badge b-acc" style="width:26px;height:26px;padding:0;justify-content:center">${n}</span><span class="t2"><b>${t}</b> ${b}</span></div>`)}
          <${Field} id="groq" label="Chiave API di Groq" hint="Salvata cifrata sul server: dopo il salvataggio vedrai solo le ultime 4 cifre" error=${state === 'bad' ? 'Groq ha rifiutato la chiave: controlla di averla copiata tutta (inizia con gsk_).' : null}><input id="groq" class="field mono" type="password" placeholder="gsk_…" value=${key} onInput=${(e) => { setKey(e.target.value); setState(''); }} /></${Field}>
          <div class="row" style="gap:8px">${replace ? html`<${Btn} onClick=${() => setReplace(false)}>Annulla</${Btn}>` : null}<${Btn} kind="p" disabled=${!key.trim() || state === 'checking'} onClick=${verify}>${state === 'checking' ? 'Verifico…' : 'Verifica e salva'}</${Btn}></div></div>`}
      <div class="banner" style="background:var(--ok-bg);color:var(--ok-fg);font-weight:500"><span><b>Gratis.</b> Sul piano gratuito Groq non addebita nulla: oltre i limiti risponde «riprova più tardi» e Orbital mette quello che hai detto nella descrizione.</span></div>
    </${Section}>
    <${Section} title="Dove usarlo"><div class="card list gi">
      <div class="item" style="cursor:default"><${Ic} n="phone" cls="acc" /><div class="col grow"><span class="b">Nell'app</span><span class="muted sm">Bottone del microfono in Nuovo task e comando «Nuovo task a voce» nella ricerca</span></div><${Btn} size="sm" icon="mic" onClick=${() => open('voice', {})}>Prova</${Btn}></div>
      <div class="item" style="cursor:default"><${Ic} n="send" cls="acc" /><div class="col grow"><span class="b">Vocali su Telegram</span><span class="muted sm">${S.prefs.telegram === 'connected' ? 'Mandali a il bot dalla chat di ' + S.account.login + ' · risponde con il riepilogo da confermare' : 'Collega prima Telegram in Impostazioni › Notifiche'}</span></div></div>
      <div class="item" style="cursor:default;flex-wrap:wrap"><div class="col grow"><span class="b">Lingua della dettatura</span><span class="muted sm">Anche i campi del task vengono scritti in questa lingua</span></div><${Dropdown} label=${{ it: 'Italiano', en: 'English' }[ai.lang]} items=${[['it', 'Italiano'], ['en', 'English']].map(([v, l]) => ({ label: l, on: ai.lang === v, onSelect: () => { update(() => { ai.lang = v; }); saved(); } }))} /></div>
    </div></${Section}>
    <p class="muted sm" style="line-height:1.55">Quello che detti passa dal riconoscimento vocale del browser (Google o Apple) e da Groq, che usa Whisper per trascrivere e un modello linguistico per compilare i campi. Orbital non conserva l'audio.</p>`;
}

// ---------- Altro (telefono) e installazione ----------
export function More() {
  const th = S.prefs.theme;
  const row = (icon, label, r, n) => html`<button type="button" class="item" onClick=${() => go(r)}><${Ic} n=${icon} cls="acc" /><span class="grow">${label}</span>${n ? html`<span class="badge">${n}</span>` : null}<${Ic} n="right" s="s" cls="muted" /></button>`;
  return html`<${Screen} title="Altro" backTo="oggi" backLabel="Oggi">
    <div class="card row" style="padding:14px;gap:14px"><span class="av" style="width:52px;height:52px;font-size:18px">${S.account.initials}</span><div class="col grow"><span class="md">${S.account.login}</span><span class="muted sm">GitHub · ${followed().length} repository seguiti</span></div><${Badge} c="b-ok">collegato</${Badge}></div>
    <span class="sh">Lavoro</span><div class="card inset list">${row('bot', 'Dependabot', 'dependabot', openPrs().length)}${row('play', 'Actions', 'actions', failedRuns().length)}${row('issue', 'Issue', 'issue', S.issues.length)}${row('bell', 'Notifiche', 'notifiche', unread())}</div>
    <span class="sh">Aspetto</span><div class="card inset list"><div class="item" style="cursor:default"><span class="grow">Tema</span><${Seg} value=${th} onChange=${(v) => update((s) => { s.prefs.theme = v; })} options=${[['light', 'Chiaro'], ['dark', 'Scuro'], ['system', 'Auto']]} /></div></div>
    <span class="sh">Impostazioni</span><div class="card inset list">${SECS.map(([id, l, i]) => row(i, l, 'impostazioni-' + id))}</div>
    <span class="sh">App</span><div class="card inset list">${row('download', 'Installa l’app', 'installa')}</div>
    <button type="button" class="btn btn-lg btn-w btn-d" onClick=${() => { update((s) => { s.authed = false; }); go('accesso'); }}><${Ic} n="logout" s="s" />Esci</button>
    <span class="muted xs" style="text-align:center">Orbital 1.0 · prototipo A</span>
  </${Screen}>`;
}

export function Install() {
  const [done, setDone] = useState(false);
  return html`<${Screen} title="Installa Orbital" sub="Aggiungi Orbital alla schermata Home: si apre a tutto schermo e riceve le notifiche push." backTo="altro" backLabel="Altro">
    <div class="card pad-l row wrap" style="gap:18px;align-items:center"><${Tile} size=${64} r=${18} /><div class="col grow" style="min-width:200px"><span class="md" style="font-size:18px">Orbital</span><span class="muted sm">orbital.esempio.it</span></div>${done ? html`<${Badge} c="b-ok" icon="checkc">Orbital è già installata su questo dispositivo.</${Badge}>` : html`<${Btn} kind="p" size="lg" icon="download" onClick=${() => { setDone(true); toast('Orbital installata'); }}>Installa l'app</${Btn}>`}</div>
    <div class="g-auto" style="--min:260px;--gap:16px">
      <div class="card pad-l col" style="gap:10px"><h3 class="md">Su iPhone e iPad</h3>${['Apri Orbital in Safari', 'Tocca Condividi', 'Scegli «Aggiungi alla schermata Home»'].map((t, i) => html`<div class="row" style="gap:10px"><span class="badge b-acc" style="width:24px;height:24px;padding:0;justify-content:center">${i + 1}</span><span class="t2">${t}</span></div>`)}</div>
      <div class="card pad-l col" style="gap:10px"><h3 class="md">Su Android e desktop</h3><div class="row" style="gap:10px"><span class="badge b-acc" style="width:24px;height:24px;padding:0;justify-content:center">1</span><span class="t2">Premi Installa l'app qui sopra o nel menu del browser</span></div></div>
      <div class="card pad-l col" style="gap:10px"><h3 class="md">Cosa cambia</h3>${['Si apre a tutto schermo, senza barre del browser', 'Notifiche push per CI fallite e nuove major', 'Funziona anche offline con gli ultimi dati'].map((t) => html`<div class="row" style="gap:10px"><${Ic} n="check" s="s" cls="c-ok" /><span class="t2">${t}</span></div>`)}</div>
    </div>
  </${Screen}>`;
}

export const SETTINGS_DLGS = { look: LookDlg, newProject: NewProjectDlg, deleteRole: DeleteRoleDlg, roleEdit: RoleEditDlg, tagEdit: TagEditDlg, telegram: TelegramDlg, twofaOn: TwofaOnDlg, twofaOff: TwofaOffDlg, agentNew: AgentNewDlg, agentCreated: AgentCreatedDlg };
