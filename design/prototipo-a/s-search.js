// Ricerca globale e comandi (⌘K su desktop, scheda Cerca su telefono).
import { html, useState, useRef, useEffect } from './lib.js?v=70';
import { S, U, update, go, open, close, toast, P, readyPrs, syncAll, readAll, mute, unread, CI, taskCol } from './store.js?v=70';
import { Ic, PT, Badge, Btn } from './ui.js?v=70';
import { Screen, useEnter } from './screen.js?v=70';

function results(q) {
  const ql = q.trim().toLowerCase();
  const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  const cmds = [
    { icon: 'merge', label: 'Mergia tutte le PR pronte', hint: readyPrs().length + ' aggiornamenti con CI verde', run: () => open('merge', {}) },
    { icon: 'plus', label: 'Nuovo task', hint: 'Crea un task in un progetto', kbd: 'N', run: () => open('task', {}) },
    { icon: 'mic', label: 'Nuovo task a voce', hint: "Detta il task: l'AI compila i campi, tu confermi", run: () => open('voice', {}) },
    { icon: dark ? 'sun' : 'moon', label: dark ? 'Passa al tema chiaro' : 'Passa al tema scuro', hint: 'Aspetto', run: () => update((s) => { s.prefs.theme = dark ? 'light' : 'dark'; }) },
    { icon: 'sync', label: 'Sincronizza tutto', hint: 'Aggiorna i dati da GitHub', run: () => syncAll() },
    { icon: 'check', label: 'Segna tutte le notifiche come lette', hint: unread() + ' non lette', run: () => readAll() },
    { icon: 'belloff', label: "Silenzia le notifiche per un'ora", hint: 'Nessun avviso su Telegram, push o email', run: () => mute('11:42') },
  ];
  const pages = [['Panoramica', 'panoramica', 'grid'], ['Dependabot', 'dependabot', 'bot'], ['Actions', 'actions', 'play'], ['Issue', 'issue', 'issue'], ['Board', 'board', 'board'], ['Impostazioni della board', 'board-impostazioni', 'settings'], ['Notifiche', 'notifiche', 'bell'],
    ['Impostazioni · Repository e GitHub', 'impostazioni-repository', 'github'], ['Impostazioni · Progetti', 'impostazioni-progetti', 'folder'], ['Impostazioni · Tag', 'impostazioni-tag', 'tag'], ['Impostazioni · Notifiche', 'impostazioni-notifiche', 'bell'], ['Impostazioni · Aspetto', 'impostazioni-aspetto', 'sun'], ['Impostazioni · Account e sicurezza', 'impostazioni-account', 'shield'], ['Impostazioni · Agenti (MCP)', 'impostazioni-agenti', 'key'], ['Impostazioni · Intelligenza artificiale', 'impostazioni-ia', 'spark']]
    .map(([l, r, i]) => ({ icon: i, label: l, run: () => go(r) }));
  const m = (s) => !ql || s.toLowerCase().includes(ql);
  const groups = [];
  const c = cmds.filter((x) => m(x.label));
  if (c.length) groups.push(['Comandi', c]);
  if (ql.length >= 2) {
    const pr = S.projects.filter((p) => m(p.name)).map((p) => ({ tile: html`<${PT} p=${p} s="s" />`, label: p.name, hint: CI[p.ci].l, run: () => go('progetto-' + p.id) }));
    const prs = S.prs.filter((r) => r.state === 'open' && (m(r.pkg) || m(P(r.proj).name))).map((r) => ({ icon: 'pr', label: 'Bump ' + r.pkg + ' a ' + r.to, hint: P(r.proj).name + ' #' + r.id, run: () => go('pr-' + r.id) }));
    const ts = S.tasks.filter((t) => m(t.title)).map((t) => ({ icon: 'board', label: t.title, hint: taskCol(t).name, run: () => open('task', { id: t.id }) }));
    const rs = S.runs.filter((r) => m(r.wf) || m(r.title) || m(String(r.id))).map((r) => ({ icon: CI[r.ci].i.split(' ')[0], label: r.wf + ' #' + r.id + ' · ' + r.title, hint: P(r.proj).name, run: () => go('run-' + r.id) }));
    const is = S.issues.filter((i) => m(i.title) || m(String(i.num))).map((i) => ({ icon: 'issue', label: i.title, hint: P(i.proj).name + ' #' + i.num, run: () => go('issue') }));
    [['Progetti', pr], ['Pull request', prs], ['Task', ts], ['Esecuzioni', rs], ['Issue', is]].forEach(([g, l]) => { if (l.length) groups.push([g, l.slice(0, 5)]); });
  } else {
    groups.push(['Progetti', S.projects.slice(0, 4).map((p) => ({ tile: html`<${PT} p=${p} s="s" />`, label: p.name, hint: CI[p.ci].l, run: () => go('progetto-' + p.id) }))]);
  }
  const pg = pages.filter((x) => m(x.label));
  if (pg.length && ql) groups.push(['Vai a', pg]);
  if (!ql) groups.push(['Vai a', pages.slice(0, 7)]);
  return groups;
}

function Panel({ inDialog }) {
  const [q, setQ] = useState('');
  const [ix, setIx] = useState(0);
  const ref = useRef(null);
  // il cursore va nel campo solo nella ricerca ⌘K, senza mai spostare la vista (sul telefono lo tocchi tu)
  useEffect(() => { if (inDialog && ref.current) { try { ref.current.focus({ preventScroll: true }); } catch (e) { ref.current.focus(); } } }, []);
  const listRef = useRef(null);
  // la voce scelta con le frecce resta sempre visibile: l'elenco scorre per seguirla
  useEffect(() => {
    const box = listRef.current; if (!box) return;
    const el = box.querySelector('.item.sel'); if (!el) return;
    const top = el.offsetTop; const bottom = top + el.offsetHeight;
    if (top < box.scrollTop + 32) box.scrollTop = Math.max(0, top - 32);
    else if (bottom > box.scrollTop + box.clientHeight - 8) box.scrollTop = bottom - box.clientHeight + 8;
  }, [ix]);
  const groups = results(q);
  const flat = groups.flatMap((g) => g[1]);
  const run = (it) => { if (inDialog) close(); it.run(); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIx(Math.min(flat.length - 1, ix + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIx(Math.max(0, ix - 1)); }
    if (e.key === 'Enter' && flat[ix]) { e.preventDefault(); run(flat[ix]); }
    if (e.key === 'Escape' && inDialog) { e.preventDefault(); e.stopPropagation(); close(); }
  };
  let k = -1;
  return html`<div class="col" style="min-height:0;flex:1">
    <div class="row" style=${'padding:14px 16px;gap:12px;' + (inDialog ? 'border-bottom:1px solid var(--line)' : '')}><${Ic} n="search" s="l" cls="muted" /><input ref=${ref} class="field" style="border:0;background:transparent;height:34px;padding:0;font-size:17px" placeholder="Cerca progetti, PR, task, esecuzioni…" aria-label="Cerca" value=${q} onInput=${(e) => { setQ(e.target.value); setIx(0); }} onKeyDown=${onKey} />${q ? html`<button type="button" class="ibtn q" aria-label="Svuota" onClick=${() => setQ('')}><${Ic} n="x" s="s" /></button>` : null}${inDialog ? html`<span class="kbd">esc</span>` : null}</div>
    <div ref=${listRef} class="col scroll" style="padding:6px 8px 12px;gap:2px;flex:1;position:relative;scroll-behavior:smooth">
      ${q.trim().length === 1 ? html`<span class="muted sm" style="padding:10px">Scrivi almeno 2 caratteri</span>` : null}
      ${groups.length ? groups.map(([g, items]) => html`<span class="eyebrow" style="padding:10px 10px 4px">${g}</span>${items.map((it) => { k += 1; const me = k; return html`<button type="button" class=${'item tight' + (me === ix ? ' sel' : '')} style="border-radius:12px" onMouseEnter=${() => setIx(me)} onClick=${() => run(it)}>${it.tile || html`<${Ic} n=${it.icon} cls="acc" />`}<div class="col grow" style="min-width:0"><span class="b ellipsis">${it.label}</span>${it.hint ? html`<span class="muted xs ellipsis">${it.hint}</span>` : null}</div>${it.kbd ? html`<span class="kbd">${it.kbd}</span>` : me === ix ? html`<span class="kbd">↵</span>` : null}</button>`; })}`) : html`<span class="muted" style="padding:20px;text-align:center">Nessun risultato per “${q}”</span>`}
    </div>
    ${inDialog ? html`<div class="row muted xs" style="padding:10px 16px;border-top:1px solid var(--line);gap:14px"><span><span class="kbd">↑</span> <span class="kbd">↓</span> per scegliere</span><span><span class="kbd">↵</span> per aprire</span></div>` : null}
  </div>`;
}

export function SearchDlg() {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, []);
  if (U.layout === 'phone') return html`<div class="scrim" style="padding:0" onClick=${close}></div><div class="bsheet slide-u" style="height:94%;max-height:94%"><div class="grab"></div><${Panel} inDialog=${true} /></div>`;
  return html`<div class="scrim top" onClick=${(e) => { if (e.target === e.currentTarget) close(); }}><div class="modal pop col" role="dialog" aria-label="Cerca" style="width:min(660px,100%);max-height:70vh;height:560px"><${Panel} inDialog=${true} /></div></div>`;
}

export function SearchPanel() {
  const enter = useEnter();
  if (U.layout === 'phone') {
    const anim = enter ? (U.swipeDir === 'none' ? '' : U.swipeDir ? ' sw-' + U.swipeDir : ' fade') : '';
    if (enter) U.swipeDir = null;
    return html`<div class=${'pscreen layer col' + anim}><div class="ptitle"><h1 class="m-title grow">Cerca</h1></div><div class="card" style="margin:8px 16px;border-radius:20px;display:flex;flex-direction:column;min-height:540px"><${Panel} /></div></div>`;
  }
  return html`<div class=${'page' + (enter ? ' fade' : '')}><h1 class="xl">Cerca</h1><div class="card col" style="min-height:520px"><${Panel} /></div></div>`;
}
