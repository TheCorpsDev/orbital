// Guscio del prototipo: palco/dispositivi, router, navigazione desktop e telefono, sovrapposizioni.
import { html, render, useState, useEffect, useRef, useLayoutEffect } from './lib.js?v=70';
import { S, U, update, emit, subscribe, go, route, back, open, close, toast, resetDemo, syncAll, openPrs, failedRuns, unread, projects, P, projectCi, CI } from './store.js?v=70';
import { Ic, Tile, Mark, PT, IB, Btn, MenuLayer, ConfirmDlg, Switch } from './ui.js?v=70';
import { ProjectsList, MergeReadyDlg, FiltersDlg } from './s-overview.js?v=70';
import { OverviewDash as Overview, TodayDash as Today, DASH_DLGS } from './s-dashboard.js?v=70';
import { Project, ProjectSettingsDlgs } from './s-project.js?v=70';
import { Dependabot, PullRequest, ClosePrDlg } from './s-dependabot.js?v=70';
import { Actions, Run } from './s-actions.js?v=70';
import { Issues } from './s-issues.js?v=70';
import { Board, BoardSettings, BOARD_DLGS } from './s-board.js?v=70';
import { TaskDlg, VoiceDlg, ApplyAllDlg, FilePreviewDlg } from './s-task.js?v=70';
import { Notifications, NotifPopover } from './s-notifications.js?v=70';
import { Settings, More, Install, SETTINGS_DLGS } from './s-settings.js?v=70';
import { Login, Callback, TwoFactor, Onboarding, Splash } from './s-auth.js?v=70';
import { SearchPanel, SearchDlg } from './s-search.js?v=70';
import { swipeDown, TABS } from './gestures.js?v=70';

const OVERLAYS = Object.assign({
  confirm: ConfirmDlg, filePreview: FilePreviewDlg, task: TaskDlg, voice: VoiceDlg, applyAll: ApplyAllDlg, merge: MergeReadyDlg, filters: FiltersDlg, search: SearchDlg, closePr: ClosePrDlg,
}, ProjectSettingsDlgs, BOARD_DLGS, SETTINGS_DLGS, DASH_DLGS);

// ---------- routing ----------
function parse(r, layout) {
  const m = (re) => r.match(re);
  let x;
  if (!S.authed) {
    if (r === 'accesso-github') return { s: 'callback' };
    if (r === 'verifica') return { s: '2fa' };
    return { s: 'login' };
  }
  if (!S.onboarded || (x = m(/^primo-avvio(?:-(\d))?$/))) return { s: 'onboarding', step: x && x[1] ? +x[1] : 1 };
  if (r === '' ) return layout === 'phone' ? { s: 'today', tab: 'today' } : { s: S.prefs.startPage === 'board' ? 'board' : S.prefs.startPage === 'dependabot' ? 'dependabot' : 'overview' };
  if (r === 'oggi') return layout === 'phone' ? { s: 'today', tab: 'today' } : { s: 'overview' };
  if (r === 'panoramica') return layout === 'phone' ? { s: 'today', tab: 'today' } : { s: 'overview' };
  if (r === 'progetti') return layout === 'phone' ? { s: 'projects', tab: 'projects' } : { s: 'overview' };
  if ((x = m(/^progetto-([a-z0-9]+)(?:-([a-z]+))?$/))) return { s: 'project', id: x[1], tab: x[2] || 'panoramica' };
  if (r === 'dependabot') return { s: 'dependabot' };
  if ((x = m(/^pr-(\d+)$/))) return { s: 'pr', id: +x[1] };
  if (r === 'actions') return { s: 'actions' };
  if ((x = m(/^run-(\d+)$/))) return { s: 'run', id: +x[1] };
  if (r === 'issue') return { s: 'issues' };
  if (r === 'board') return { s: 'board', tab: 'board' };
  if (r === 'board-impostazioni' || (x = m(/^board-impostazioni-(.+)$/))) return { s: 'boardSettings', target: x ? x[1] : null };
  if (r === 'notifiche') {
    if (layout !== 'phone') {
      // indirizzo diretto alle notifiche su desktop: torna alla panoramica e apre il pannello, una volta sola
      if (!U.notifRedirect) { U.notifRedirect = true; setTimeout(() => { history.replaceState(null, '', '#panoramica'); U.notifRedirect = false; U.notifOpen = true; emit(); }, 0); }
      return { s: 'overview' };
    }
    return { s: 'notifications' };
  }
  if (r === 'cerca') return layout === 'phone' ? { s: 'search', tab: 'search' } : { s: 'search' };
  if ((x = m(/^impostazioni(?:-([a-z]+))?$/))) return { s: 'settings', sec: x[1] || (layout === 'phone' ? null : 'repository') };
  if (r === 'altro') return { s: 'more' };
  if (r === 'installa') return { s: 'install' };
  return { s: layout === 'phone' ? 'today' : 'overview', tab: 'today' };
}

const SCREENS = {
  overview: Overview, today: Today, projects: ProjectsList, project: Project, dependabot: Dependabot, pr: PullRequest, actions: Actions, run: Run, issues: Issues,
  board: Board, boardSettings: BoardSettings, notifications: Notifications, search: SearchPanel, settings: Settings, more: More, install: Install,
};

// ---------- banner ----------
function Banners() {
  const out = [];
  if (U.scen.offline) out.push(html`<div class="banner" style="background:var(--warn-bg);color:var(--warn-fg)"><${Ic} n="wifioff" s="s" /><span class="grow">Sei offline. Stai vedendo i dati di 10 minuti fa.</span></div>`);
  if (U.scen.update) out.push(html`<div class="banner" style="background:var(--info-bg);color:var(--info-fg)"><${Ic} n="download" s="s" /><span class="grow">È disponibile una nuova versione di Orbital.</span><${Btn} size="sm" kind="p" onClick=${() => { U.scen.update = false; update(); toast('Orbital aggiornata'); }}>Aggiorna</${Btn}></div>`);
  if (U.scen.syncFailed) out.push(html`<div class="banner" style="background:var(--fail-bg);color:var(--fail-fg)"><${Ic} n="alert" s="s" /><span class="grow">Sincronizzazione non riuscita: l'accesso della GitHub App è scaduto.</span><${Btn} size="sm" onClick=${() => { U.scen.syncFailed = false; update(); toast('GitHub App ricollegata'); }}>Ricollega</${Btn}></div>`);
  return out.length ? html`<div class="col" style="gap:8px">${out}</div>` : null;
}

// ---------- desktop / tablet ----------
const DNAV = [
  ['overview', 'panoramica', 'grid', 'Panoramica'],
  ['dependabot', 'dependabot', 'bot', 'Dependabot', 'updates', 'w'],
  ['actions', 'actions', 'play', 'Actions', 'failed', 'f'],
  ['issues', 'issue', 'issue', 'Issue', 'issues', ''],
  ['board', 'board', 'board', 'Board'],
];
const ACTIVE = { pr: 'dependabot', run: 'actions', boardSettings: 'board' };

function crumbs(rt) {
  const map = { overview: [['Panoramica']], dependabot: [['Dependabot']], actions: [['Actions']], issues: [['Issue']], board: [['Board']], notifications: [['Notifiche']], search: [['Cerca']], more: [['Altro']], install: [['Installa Orbital']] };
  if (map[rt.s]) return map[rt.s];
  if (rt.s === 'project') { const p = P(rt.id); return [['Progetti', 'panoramica'], [p ? p.name : '?']]; }
  if (rt.s === 'pr') { const r = S.prs.find((x) => x.id === rt.id); return [['Dependabot', 'dependabot'], [r ? P(r.proj).name : '', r ? 'progetto-' + r.proj : null], ['Pull request #' + rt.id]]; }
  if (rt.s === 'run') { const r = S.runs.find((x) => x.id === rt.id); return [['Actions', 'actions'], [r ? P(r.proj).name : '', r ? 'progetto-' + r.proj : null], [(r ? r.wf : '') + ' #' + rt.id]]; }
  if (rt.s === 'boardSettings') return [['Board', 'board'], ['Impostazioni della board']];
  if (rt.s === 'settings') return [['Impostazioni', 'impostazioni'], [SEC_LABEL[rt.sec] || '']];
  return [['']];
}
export const SEC_LABEL = { repository: 'Repository e GitHub', progetti: 'Progetti', ruoli: 'Ruoli dei repository', tag: 'Tag', notifiche: 'Notifiche', aspetto: 'Aspetto', account: 'Account e sicurezza', agenti: 'Agenti (MCP)', ia: 'Intelligenza artificiale' };

export const SB_MODES = [['full', 'Completa', 'sidebar', 'Icone e nomi, con i progetti'], ['rail', 'Solo icone', 'grid', 'Una colonna stretta, i nomi al passaggio'], ['hidden', 'Nascosta', 'x', 'Tutto lo spazio ai contenuti']];
export const SB_NEXT = { full: 'rail', rail: 'hidden', hidden: 'full' };
const SB_NEXT_LABEL = { full: 'ridurla a icone', rail: 'nasconderla', hidden: 'mostrarla completa' };
export const sidebarMode = () => { const m = S.prefs.sidebar || 'full'; return U.layout === 'tablet' && m === 'full' ? 'rail' : m; };
export const setSidebar = (v) => { update((s) => { s.prefs.sidebar = v; }); toast('Barra laterale: ' + SB_MODES.find((m) => m[0] === v)[1].toLowerCase(), { ms: 1400 }); };

function Sidebar({ rt }) {
  const counts = { updates: openPrs().length, failed: failedRuns().length, unread: unread(), issues: U.scen.empty ? 0 : S.issues.length };
  const act = ACTIVE[rt.s] || rt.s;
  return html`<nav class="side glass" aria-label="Principale">
    <div class="row logo-row" style="padding:2px 4px 14px 8px;gap:10px"><${Tile} size=${32} /><span class="lbl md" style="font-size:17px;letter-spacing:-.02em">Orbital</span></div>
    <button type="button" class="nav" onClick=${() => open('search')} aria-label="Cerca"><${Ic} n="search" /><span class="lbl">Cerca</span><span class="cnt kbd">${kbd('K')}</span></button>
    <div style="height:8px"></div>
    ${DNAV.map(([key, r, icon, label, badge, tone]) => html`<button type="button" class=${'nav' + (act === key || (key === 'notifications' && U.notifOpen) ? ' on' : '')} onClick=${() => go(r)} aria-label=${label} title=${label} aria-current=${act === key ? 'page' : null}><${Ic} n=${icon} /><span class="lbl">${label}</span>${badge && counts[badge] ? html`<span class=${'cnt ' + tone}>${counts[badge]}</span>` : null}</button>`)}
    <div class="sect"><span class="eyebrow">Progetti</span><button type="button" class="ibtn q" style="width:26px;height:26px" aria-label="Gestisci progetti" title="Gestisci progetti" onClick=${() => go('impostazioni-progetti')}><${Ic} n="plus" s="s" /></button></div>
    ${U.scen.empty ? html`<span class="muted sm lbl" style="padding:0 10px">Nessun progetto seguito</span>` : projects().map((p) => html`<button type="button" class=${'nav' + (rt.s === 'project' && rt.id === p.id ? ' on' : '')} onClick=${() => go('progetto-' + p.id)} aria-label=${p.name}><${PT} p=${p} s="s" /><span class="lbl ellipsis">${p.name}</span><span class="cnt"><span class=${'dot ' + CI[projectCi(p)].d} style="display:inline-block"></span></span></button>`)}
    <span class="grow"></span>
    <button type="button" class=${'nav' + (rt.s === 'settings' ? ' on' : '')} onClick=${() => go('impostazioni')} aria-label="Impostazioni"><${Ic} n="settings" /><span class="lbl">Impostazioni</span></button>
    <button type="button" class="nav" aria-haspopup="menu" aria-label="Account" onClick=${(e) => accountMenu(e.currentTarget)}><span class="av" style="width:24px;height:24px;font-size:10px">${S.account.initials}</span><span class="lbl">${S.account.login}</span><${Ic} n="more" s="s" cls="cnt" /></button>
  </nav>`;
}

import { openMenu, kbd } from './store.js?v=70';
function accountMenu(el) {
  openMenu(el, [
    { header: S.account.login + ' · GitHub' },
    { label: 'Account e sicurezza', icon: 'shield', onSelect: () => go('impostazioni-account') },
    { label: 'Aspetto', icon: 'sun', onSelect: () => go('impostazioni-aspetto') },
    { label: 'Installa l’app', icon: 'download', onSelect: () => go('installa') },
    '-',
    { label: 'Esci', icon: 'logout', danger: true, onSelect: () => logout() },
  ], { width: 240 });
}
export function logout() { update((s) => { s.authed = false; }); go('accesso'); toast('Sei uscito da Orbital'); }

function Toolbar({ rt }) {
  const cs = crumbs(rt);
  const canBack = ['project', 'pr', 'run', 'boardSettings'].includes(rt.s);
  const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  const sb = sidebarMode();
  return html`<header class="toolbar glass">
    <button type="button" class="ibtn q" aria-label=${'Barra laterale: ' + SB_MODES.find((m) => m[0] === sb)[1].toLowerCase() + '. Premi per ' + SB_NEXT_LABEL[sb]} title=${'Barra laterale · premi per ' + SB_NEXT_LABEL[sb] + ' (' + kbd('\\') + ')'} onClick=${() => setSidebar(SB_NEXT[sb])}><${Ic} n="sidebar" /></button>
    ${canBack ? html`<${IB} icon="left" label="Indietro" onClick=${() => back(cs[0][1] || 'panoramica')} />` : null}
    <nav class="crumb grow" aria-label="Percorso">${cs.map((c, i) => html`${i ? html`<${Ic} n="right" s="s" />` : null}${c[1] ? html`<button type="button" onClick=${() => go(c[1])}>${c[0]}</button>` : html`<span class="cur">${c[0]}</span>`}`)}</nav>
    ${U.layout === 'desktop' ? html`<button type="button" class="searchbox" style="width:280px" onClick=${() => open('search')}><${Ic} n="search" s="s" /><span class="grow">Cerca progetti, PR, task…</span><span class="kbd">${kbd('K')}</span></button>` : html`<${IB} icon="search" label="Cerca" onClick=${() => open('search')} />`}
    <${IB} icon="sync" label="Sincronizza tutto" cls=${U.syncing ? 'syncing' : ''} onClick=${() => syncAll()} />
    <${IB} icon=${dark ? 'sun' : 'moon'} label=${dark ? 'Passa al tema chiaro' : 'Passa al tema scuro'} onClick=${() => update((s) => { s.prefs.theme = dark ? 'light' : 'dark'; })} />
    <button type="button" class=${'ibtn q notifbell' + (U.notifOpen ? ' on' : '')} aria-haspopup="dialog" aria-expanded=${!!U.notifOpen} aria-label=${'Notifiche, ' + unread() + ' non lette'} title="Notifiche" onClick=${() => go('notifiche')}><${Ic} n="bell" />${unread() ? html`<span class="pip">${unread()}</span>` : null}</button>
    <${Btn} kind="p" icon="plus" onClick=${() => open('task', {})}>${U.layout === 'desktop' ? 'Nuovo task' : ''}</${Btn}>
  </header>`;
}

function DesktopShell({ rt }) {
  const Screen = SCREENS[rt.s] || SCREENS.overview;
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = 0; }, [route()]);
  return html`<div class=${'layer shell side-' + sidebarMode()}>
    <${Sidebar} rt=${rt} />
    <div class="main">
      <${Toolbar} rt=${rt} />
      <main class="content" ref=${ref} id="content"><${Banners} />${U.scen.offline || U.scen.update || U.scen.syncFailed ? html`<div style="height:14px"></div>` : null}<${Screen} rt=${rt} key=${route()} /></main>
    </div>
  </div>`;
}

// ---------- telefono ----------
function PhoneShell({ rt }) {
  const Screen = SCREENS[rt.s] || SCREENS.today;
  const showTabs = ['today', 'projects', 'board', 'search', 'more', 'notifications', 'settings'].includes(rt.s) && !(rt.s === 'settings' && rt.sec);
  const tab = rt.tab || (rt.s === 'project' ? 'projects' : ['pr', 'run', 'dependabot', 'actions', 'issues', 'notifications', 'more', 'settings', 'install'].includes(rt.s) ? 'today' : rt.s === 'boardSettings' ? 'board' : '');
  const n = unread() + failedRuns().length;
  const tabIdx = TABS.findIndex((t) => t[0] === rt.s && rt.tab);
  const backTo = { today: 'oggi', projects: 'progetti', board: 'board', search: 'cerca' }[tab] || 'oggi';
  // schermate vicine, disegnate ai lati solo mentre si trascina (si muovono insieme a quella corrente)
  const prevRoute = U.stack && U.stack.length ? U.stack[U.stack.length - 1] : backTo;
  const peekLeft = U.peek ? (tabIdx > 0 ? TABS[tabIdx - 1][1] : tabIdx < 0 ? prevRoute : null) : null;
  const peekRight = U.peek && tabIdx >= 0 && tabIdx < TABS.length - 1 ? TABS[tabIdx + 1][1] : null;
  const peek = (r, side) => { const prt = parse(r, 'phone'); const P2 = SCREENS[prt.s] || SCREENS.today; return html`<div class="ppeek" data-side=${side} aria-hidden="true" key=${'peek-' + side}><${P2} rt=${prt} /></div>`; };
  return html`${peekLeft ? peek(peekLeft, 'left') : null}${peekRight ? peek(peekRight, 'right') : null}<div class="pswipe" onPointerDown=${(e) => swipeDown(e, tabIdx, backTo)}><${Screen} rt=${rt} key=${route()} /></div>
    ${showTabs ? html`<nav class="tabbar glass-x" aria-label="Principale">
      <button type="button" class=${'tab' + (tab === 'today' ? ' on' : '')} onClick=${() => go('oggi')}><span class="tico"><${Ic} n="inbox" />${n ? html`<span class="pip">${n}</span>` : null}</span><span class="tlbl">Oggi</span></button>
      <button type="button" class=${'tab' + (tab === 'projects' ? ' on' : '')} onClick=${() => go('progetti')}><span class="tico"><${Ic} n="folder" /></span><span class="tlbl">Progetti</span></button>
      <button type="button" class=${'tab' + (tab === 'board' ? ' on' : '')} onClick=${() => go('board')}><span class="tico"><${Ic} n="board" /></span><span class="tlbl">Board</span></button>
      <button type="button" class=${'tab' + (tab === 'search' ? ' on' : '')} onClick=${() => go('cerca')}><span class="tico"><${Ic} n="search" /></span><span class="tlbl">Cerca</span></button>
    </nav>` : null}`;
}

// ---------- barra del prototipo ----------
const INDEX = [
  ['Accesso', [['Accesso', 'accesso', 'out'], ['Accesso con GitHub (callback)', 'accesso-github', 'out'], ['Verifica in due passaggi', 'verifica', 'out'], ['Primo avvio · 1 Collega GitHub', 'primo-avvio-1', 'onb'], ['Primo avvio · 2 Repository', 'primo-avvio-2', 'onb'], ['Primo avvio · 3 Tag', 'primo-avvio-3', 'onb'], ['Primo avvio · 4 Notifiche', 'primo-avvio-4', 'onb']]],
  ['Principale', [['Panoramica (desktop) / Oggi (telefono)', 'panoramica'], ['Progetti (telefono)', 'progetti'], ['Progetto · Panoramica', 'progetto-orbital'], ['Progetto · Info', 'progetto-orbital-info'], ['Progetto · Pull request', 'progetto-orbital-pr'], ['Progetto · Actions', 'progetto-orbital-actions'], ['Progetto · Issue', 'progetto-orbital-issue'], ['Progetto · Task', 'progetto-orbital-task'], ['Progetto · Impostazioni', 'progetto-orbital-impostazioni']]],
  ['Lavoro', [['Dependabot', 'dependabot'], ['Pull request (pronta)', 'pr-412'], ['Pull request (major)', 'pr-409'], ['Pull request (CI fallita)', 'pr-87'], ['Actions', 'actions'], ['Esecuzione fallita', 'run-1287'], ['Esecuzione in corso', 'run-318'], ['Issue', 'issue'], ['Board', 'board'], ['Impostazioni della board', 'board-impostazioni'], ['Notifiche', 'notifiche'], ['Cerca', 'cerca']]],
  ['Impostazioni', [['Repository e GitHub', 'impostazioni-repository'], ['Progetti', 'impostazioni-progetti'], ['Ruoli dei repository', 'impostazioni-ruoli'], ['Tag', 'impostazioni-tag'], ['Notifiche', 'impostazioni-notifiche'], ['Aspetto', 'impostazioni-aspetto'], ['Account e sicurezza', 'impostazioni-account'], ['Agenti (MCP)', 'impostazioni-agenti'], ['Intelligenza artificiale', 'impostazioni-ia'], ['Altro (telefono)', 'altro'], ['Installa l’app', 'installa']]],
];
const DIALOGS = [
  ['Nuovo task', () => open('task', {})], ['Task esistente', () => open('task', { id: 4 })], ['Task di gruppo (3 progetti)', () => open('task', { id: 12 })], ['Nuovo task a voce', () => open('voice', {})],
  ['Mergia le pronte', () => open('merge', {})], ['Filtri della panoramica', () => open('filters', {})], ['Ricerca ' + kbd('K'), () => open('search', {})],
];

function DevBar() {
  const [hidden, setHidden] = useState(false);
  if (hidden) return html`<button type="button" class="dbtn" style="position:fixed;bottom:calc(10px + env(safe-area-inset-bottom,0px));left:max(10px,env(safe-area-inset-left,0px));z-index:300;background:var(--dev);color:var(--on-dev);border:0;border-radius:99px;padding:8px 12px;font:600 12px var(--font);cursor:pointer" onClick=${() => setHidden(false)}>Prototipo</button>`;
  const th = S.prefs.theme;
  return html`<div class="devbar" role="toolbar" aria-label="Controlli del prototipo">
    <span style="display:inline-flex;align-items:center;gap:8px"><${Tile} size=${22} r=${6} /><b>Orbital · A Cristallo</b><span class="lbl">prototipo</span></span>
    <span class="grow" style="flex:1"></span>
    <div class="dseg" role="group" aria-label="Dispositivo">${[['auto', 'Adatta', 'grid'], ['desktop', 'Desktop', 'monitor'], ['tablet', 'Tablet', 'sidebar'], ['phone', 'Telefono', 'phone']].map(([v, l, i]) => html`<button type="button" class=${U.device === v ? 'on' : ''} aria-pressed=${U.device === v} onClick=${() => { U.device = v; update(); }}><${Ic} n=${i} />${l}</button>`)}</div>
    <div class="dseg" role="group" aria-label="Tema">${[['light', 'Chiaro'], ['dark', 'Scuro'], ['system', 'Sistema']].map(([v, l]) => html`<button type="button" class=${th === v ? 'on' : ''} aria-pressed=${th === v} onClick=${() => update((s) => { s.prefs.theme = v; })}>${l}</button>`)}</div>
    <button type="button" class="dbtn" onClick=${() => { U.devOpen = !U.devOpen; emit(); }} aria-expanded=${U.devOpen}>Schermate e scenari</button>
    <button type="button" class="dbtn" onClick=${() => setHidden(true)} aria-label="Nascondi la barra del prototipo">Nascondi</button>
  </div>`;
}

function DevPanel() {
  if (!U.devOpen) return null;
  const goTo = (r, kind) => {
    U.devOpen = false;
    if (kind === 'out') update((s) => { s.authed = false; });
    else if (kind === 'onb') update((s) => { s.authed = true; s.onboarded = false; });
    else update((s) => { s.authed = true; s.onboarded = true; });
    go(r);
  };
  const sc = (k, l, hint) => html`<div class="dp-row"><div class="col grow"><span class="b">${l}</span>${hint ? html`<span class="muted xs">${hint}</span>` : null}</div><${Switch} on=${U.scen[k]} label=${l} onChange=${(v) => { U.scen[k] = v; update(); }} /></div>`;
  return html`<div class="devpanel pop" role="dialog" aria-label="Schermate e scenari">
    <div class="dp-h"><b class="grow" style="font-size:15px">Schermate e scenari</b><button type="button" class="ibtn q" aria-label="Chiudi" onClick=${() => { U.devOpen = false; emit(); }}><${Ic} n="x" /></button></div>
    <div class="dp-s">Scenari</div>
    ${sc('offline', 'Offline', 'Banner dei dati non aggiornati')}${sc('update', 'Nuova versione', 'Banner «Aggiorna»')}${sc('syncFailed', 'Sincronizzazione fallita', 'GitHub App scaduta')}${sc('allGood', 'Tutto in ordine', 'Nessuna PR in attesa, CI verdi')}${sc('empty', 'Account vuoto', 'Nessun progetto seguito')}
    <div class="dp-row"><span class="b grow">Dettatura</span><select class="field" style="width:auto;height:34px" aria-label="Esito della dettatura" value=${U.scen.voice} onChange=${(e) => { U.scen.voice = e.target.value; update(); }}><option value="ok">Funziona</option><option value="no_key">Manca la chiave Groq</option><option value="rate_limited">Limite Groq raggiunto</option><option value="no_mic">Nessun microfono</option></select></div>
    <div class="dp-row"><span class="b grow">Accesso GitHub</span><select class="field" style="width:auto;height:34px" aria-label="Esito dell'accesso" value=${U.scen.callback} onChange=${(e) => { U.scen.callback = e.target.value; update(); }}><option value="ok">Riuscito</option><option value="cancelled">Annullato</option><option value="notAllowed">Account non autorizzato</option><option value="failed">Errore</option></select></div>
    ${INDEX.map(([g, items]) => html`<div class="dp-s">${g}</div><div class="dp-l">${items.map(([l, r, k]) => html`<button type="button" onClick=${() => goTo(r, k)}><${Ic} n="right" s="s" cls="muted" />${l}</button>`)}</div>`)}
    <div class="dp-s">Finestre</div><div class="dp-l">${DIALOGS.map(([l, f]) => html`<button type="button" onClick=${() => { U.devOpen = false; update((s) => { s.authed = true; s.onboarded = true; }); f(); }}><${Ic} n="layers" s="s" cls="muted" />${l}</button>`)}</div>
    <div class="dp-l" style="padding-bottom:14px"><button type="button" onClick=${() => { U.devOpen = false; resetDemo(); }}><${Ic} n="undo" s="s" cls="muted" />Ripristina i dati della demo</button></div>
  </div>`;
}

// ---------- radice ----------
const SIZES = { desktop: [1440, 900], tablet: [834, 1112], phone: [390, 844] };

function Stage({ children }) {
  const stageRef = useRef(null); const frameRef = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = stageRef.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setBox({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  const dev = U.device;
  let w = box.w; let h = box.h; let scale = 1;
  if (dev !== 'auto' && box.w) {
    [w, h] = SIZES[dev];
    scale = Math.min(1, (box.w - 32) / w, (box.h - 32) / h);
  }
  const layout = w < 640 ? 'phone' : w < 1024 ? 'tablet' : 'desktop';
  if (U.layout !== layout || U.narrow !== (w < 1280)) { U.layout = layout; U.narrow = w < 1280; }
  return html`<div class=${'stage' + (dev === 'auto' ? ' auto' : '')} ref=${stageRef}>
    <div class=${'frame dev-' + dev} ref=${frameRef} style=${dev === 'auto' ? '' : `width:${w}px;height:${h}px;transform:scale(${scale})`}>${box.w ? children : null}</div>
  </div>`;
}

function App() {
  const [, force] = useState(0);
  useEffect(() => subscribe(() => force((x) => x + 1)), []);
  useEffect(() => {
    const onHash = () => { U.overlays = []; U.menu = null; force((x) => x + 1); };
    window.addEventListener('hashchange', onHash);
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (S.authed) open('search'); }
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') { e.preventDefault(); setSidebar(SB_NEXT[sidebarMode()]); }
    };
    window.addEventListener('keydown', onKey);
    setTimeout(() => { U.splash = false; emit(); }, 900);
    return () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('keydown', onKey); };
  }, []);
  useEffect(() => {
    const t = S.prefs.theme;
    if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  });
  return html`<${DevBar} /><${Stage}><${AppBody} /></${Stage}><${DevPanel} />`;
}

function AppBody() {
  const layout = U.layout;
  const rt = parse(route(), layout);
  const top = U.overlays[U.overlays.length - 1];
  const cls = 'app oa lay-' + layout + (U.narrow ? ' lay-narrow' : '') + (S.prefs.density === 'compact' ? ' dense' : '') + (S.prefs.reduceGlass ? ' noglass' : '');
  let body;
  if (U.splash) body = html`<${Splash} />`;
  else if (rt.s === 'login') body = html`<${Login} />`;
  else if (rt.s === 'callback') body = html`<${Callback} />`;
  else if (rt.s === '2fa') body = html`<${TwoFactor} />`;
  else if (rt.s === 'onboarding') body = html`<${Onboarding} step=${rt.step} />`;
  else body = layout === 'phone' ? html`<${PhoneShell} rt=${rt} />` : html`<${DesktopShell} rt=${rt} />`;
  return html`<div class=${cls}>
    <div class="wall"></div>
    ${body}
    ${U.overlays.map((o, i) => { const C = OVERLAYS[o.type]; return C ? html`<div style=${i < U.overlays.length - 1 ? 'display:none' : ''} key=${o.key}><${C} ...${o.props} /></div>` : null; })}
    ${U.notifOpen && layout !== 'phone' && S.authed && !U.splash ? html`<${NotifPopover} />` : null}
    <${MenuLayer} />
    ${U.toasts.slice(-1).map((t) => html`<div class="toast" role="status" key=${t.id}><${Ic} n=${t.kind === 'fail' ? 'xc' : 'checkc'} cls=${t.kind === 'fail' ? 'c-fail' : ''} style="color:var(--ok)" />${t.msg}${t.undo ? html`<button type="button" class="btn btn-sm btn-q" style="color:inherit;margin-left:4px" onClick=${t.undo}>Annulla</button>` : null}</div>`)}
  </div>`;
}

render(html`<${App} />`, document.getElementById('root'));
