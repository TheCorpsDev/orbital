// Centro Dependabot e dettaglio della pull request.
import { html, useState } from './lib.js?v=70';
import { S, U, update, emit, go, open, close, toast, P, openPrs, isReady, mergePrs, CI, KIND, tagOf, confirmDialog, newTaskDraft, openMenu } from './store.js?v=70';
import { Ic, PT, Btn, IB, Badge, CiBadge, KindBadge, Seg, Switch, Check, Empty, Modal, Dropdown, Ring, Field } from './ui.js?v=70';
import { Screen, Section, isPhone } from './screen.js?v=70';
import { RELEASE_NOTES, FILES_CHANGED } from './data.js?v=70';

if (!U.depF) U.depF = {};
const F = () => Object.assign({ type: 'all', ci: 'all', eco: [], tags: [], by: 'project', collapsed: [] }, U.depF);

function act(r) {
  if (isReady(r)) return ['Mergia', 'ok', () => mergePrs([r.id])];
  if (r.ci === 'fail') return ['Rebase', '', () => { toast('Rebase richiesto a Dependabot'); }];
  if (r.ci === 'run') return ['Attendi', '', () => toast('Ti avviso quando la CI finisce')];
  return ['Crea task', '', () => open('task', { draft: newTaskDraft({ owner: ['p', r.proj], title: 'Valutare ' + r.pkg + ' ' + r.to, link: ['pr', r.id], prio: 'medium', type: 'fix' }) })];
}
function moreMenu(el, r) {
  openMenu(el, [
    { label: 'Apri il dettaglio', icon: 'right', onSelect: () => go('pr-' + r.id) },
    { label: 'Rebase', icon: 'branch', onSelect: () => toast('Rebase richiesto a Dependabot') },
    { label: 'Ignora questa versione', icon: 'skip', onSelect: () => { update(() => { r.state = 'closed'; }); toast('Dependabot ignorerà queste versioni'); } },
    { label: 'Crea task', icon: 'board', onSelect: () => open('task', { draft: newTaskDraft({ owner: ['p', r.proj], title: 'Aggiornare ' + r.pkg + ' a ' + r.to, link: ['pr', r.id] }) }) },
    '-', { label: 'Apri su GitHub', icon: 'ext', onSelect: () => window.open('https://github.com/' + P(r.proj).repos[0].name + '/pull/' + r.id, '_blank') },
  ], { alignRight: true, width: 230 });
}

function Row({ r, showProj }) {
  const on = U.sel.includes(r.id);
  const [label, kind, fn] = act(r);
  return html`<div class=${'item' + (on ? ' sel' : '')} style="cursor:default;flex-wrap:wrap;gap:10px">
    <${Check} on=${on} label=${'Seleziona ' + r.pkg + ' in ' + P(r.proj).name} onChange=${() => { U.sel = on ? U.sel.filter((x) => x !== r.id) : U.sel.concat(r.id); emit(); }} />
    ${showProj ? html`<${PT} p=${P(r.proj)} s="s" />` : null}
    <button type="button" class="col grow" style="appearance:none;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;padding:0;min-width:140px" onClick=${() => go('pr-' + r.id)}><span class="b mono ellipsis">${showProj ? P(r.proj).name : r.pkg}</span><span class="muted sm">#${r.id} · ${r.eco} · ${r.when}${isPhone() ? ' · ' + r.from + ' → ' + r.to : ''}</span></button>
    ${isPhone() ? null : html`<span class="mono sm">${r.from} <span class="muted">→</span> <b>${r.to}</b></span>`}
    <${KindBadge} k=${r.kind} /><${CiBadge} ci=${r.ci} short=${isPhone()} />
    <${Btn} size="sm" kind=${kind} onClick=${fn}>${label}</${Btn}>
    <button type="button" class="ibtn q" aria-haspopup="menu" aria-label=${'Altre azioni per ' + r.pkg} onClick=${(e) => moreMenu(e.currentTarget, r)}><${Ic} n="more" /></button>
  </div>`;
}

export function Dependabot() {
  const f = F();
  const setF = (patch) => { U.depF = Object.assign({}, f, patch); emit(); };
  const all = openPrs();
  let list = all;
  if (f.type !== 'all') list = list.filter((r) => (f.type === 'ready' ? isReady(r) : r.kind === f.type));
  if (f.ci !== 'all') list = list.filter((r) => r.ci === f.ci);
  if (f.eco.length) list = list.filter((r) => f.eco.includes(r.eco));
  if (f.tags.length) list = list.filter((r) => P(r.proj).tags.some((t) => f.tags.includes(t)));
  const ready = all.filter(isReady);
  const projCount = new Set(all.map((r) => r.proj)).size;
  const groups = f.by === 'project'
    ? [...new Set(list.map((r) => r.proj))].map((id) => ({ key: id, title: P(id).name, tile: html`<${PT} p=${P(id)} s="s" />`, items: list.filter((r) => r.proj === id) }))
    : [...new Set(list.map((r) => r.pkg))].map((pkg) => ({ key: pkg, title: pkg, tile: html`<${Ic} n="box" cls="muted" />`, mono: true, items: list.filter((r) => r.pkg === pkg) }));
  const toggle = (k) => setF({ collapsed: f.collapsed.includes(k) ? f.collapsed.filter((x) => x !== k) : f.collapsed.concat(k) });
  const sel = U.sel.filter((id) => all.some((r) => r.id === id));
  const selNotReady = sel.filter((id) => !isReady(all.find((r) => r.id === id))).length;
  const kc = (k) => all.filter((r) => r.kind === k).length;
  const ecos = [...new Set(S.prs.map((r) => r.eco))];
  return html`<${Screen} title="Aggiornamenti Dependabot" backTo="oggi" backLabel="Oggi"
    sub=${all.length ? `${all.length} aggiornamenti in ${projCount} progetti · ${ready.length} pronti al merge` : 'Nessun aggiornamento in attesa'}
    actions=${html`<${Seg} value=${f.by} label="Raggruppa" onChange=${(v) => setF({ by: v, collapsed: [] })} options=${[['project', 'Per progetto'], ['package', 'Per pacchetto']]} />${ready.length ? html`<${Btn} icon="check" onClick=${() => { U.sel = ready.map((r) => r.id); emit(); }}>Seleziona le ${ready.length} pronte</${Btn}>` : null}`}>
    <div class=${isPhone() ? 'hscroll' : 'row wrap'} style="gap:6px">
      ${[['all', 'Tutti', all.length], ['ready', 'Pronte', ready.length], ['patch', 'Patch', kc('patch')], ['minor', 'Minor', kc('minor')], ['major', 'Major', kc('major')], ['sicurezza', 'Sicurezza', kc('sicurezza')]].map(([v, l, n]) => html`<button type="button" class=${'chip' + (f.type === v ? ' on' : '')} onClick=${() => setF({ type: v })}>${l} <span class="n">${n}</span></button>`)}
      ${isPhone() ? null : html`<span class="grow"></span>`}
      <${Dropdown} icon="filter" label=${'CI: ' + { all: 'tutte', ok: 'verde', fail: 'fallita', run: 'in corso' }[f.ci]} items=${[['all', 'Tutte'], ['ok', 'Verde'], ['fail', 'Fallita'], ['run', 'In corso']].map(([v, l]) => ({ label: l, on: f.ci === v, onSelect: () => setF({ ci: v }) }))} />
      <${Dropdown} icon="layers" label=${f.eco.length ? 'Ecosistema: ' + f.eco.join(', ') : 'Ecosistema'} items=${ecos.map((e) => ({ label: e, multi: true, keep: true, on: f.eco.includes(e), onSelect: () => { setF({ eco: f.eco.includes(e) ? f.eco.filter((x) => x !== e) : f.eco.concat(e) }); U.menu = null; } }))} />
      <${Dropdown} icon="tag" label=${f.tags.length ? f.tags.map((t) => tagOf(t).name).join(', ') : 'Tag'} items=${S.tags.map((t) => ({ label: t.name, dot: 'd-' + t.color, multi: true, on: f.tags.includes(t.id), onSelect: () => setF({ tags: f.tags.includes(t.id) ? f.tags.filter((x) => x !== t.id) : f.tags.concat(t.id) }) }))} />
      <${Btn} size="sm" kind="q" onClick=${() => setF({ collapsed: f.collapsed.length ? [] : groups.map((g) => g.key) })}>${f.collapsed.length ? 'Apri tutti' : 'Chiudi tutti'}</${Btn}>
    </div>
    ${!list.length ? html`<div class="card"><${Empty} icon="bot" title="Nessun aggiornamento in attesa" body="Dependabot non ha PR aperte nei progetti filtrati." action=${f.type !== 'all' || f.ci !== 'all' || f.eco.length || f.tags.length ? html`<${Btn} onClick=${() => setF({ type: 'all', ci: 'all', eco: [], tags: [] })}>Azzera filtri</${Btn}>` : null} /></div>` : null}
    ${groups.map((g) => { const closed = f.collapsed.includes(g.key); const gReady = g.items.filter(isReady); return html`<div class="card gi" key=${g.key}>
      <div class="row" style="padding:12px 14px;gap:10px">
        <button type="button" class="row grow" style="appearance:none;border:0;background:none;font:inherit;color:inherit;cursor:pointer;padding:0;gap:10px;text-align:left;min-width:0" aria-expanded=${!closed} aria-label=${'Apri o chiudi ' + g.title} onClick=${() => toggle(g.key)}><${Ic} n=${closed ? 'right' : 'down'} s="s" cls="muted" />${g.tile}<span class=${'md ellipsis' + (g.mono ? ' mono' : '')}>${g.title}</span><span class="muted sm">${g.items.length}</span></button>
        ${gReady.length ? html`<${Btn} size="sm" onClick=${() => { const ids = gReady.map((r) => r.id); const allIn = ids.every((i) => U.sel.includes(i)); U.sel = allIn ? U.sel.filter((x) => !ids.includes(x)) : [...new Set(U.sel.concat(ids))]; emit(); }}>Seleziona gruppo</${Btn}>` : null}
      </div>
      ${closed ? null : html`<div class="list" style="border-top:1px solid var(--line)">${g.items.map((r) => html`<${Row} r=${r} showProj=${f.by === 'package'} key=${r.id} />`)}</div>`}
    </div>`; })}
    ${sel.length ? html`<div class="bulk glass-x pop" style=${isPhone() ? 'bottom:calc(16px + env(safe-area-inset-bottom,0px))' : ''}><span class="b">${sel.length} selezionate</span><span class="muted sm">${selNotReady ? selNotReady + ' non pronte verranno saltate' : 'tutte con CI verde'}</span><${Btn} kind="q" onClick=${() => { U.sel = []; emit(); }}>Annulla</${Btn}><${Btn} kind="p" icon="merge" disabled=${sel.length === selNotReady} onClick=${() => open('merge', { ids: sel.filter((id) => isReady(all.find((r) => r.id === id))) })}>Mergia ${sel.length - selNotReady}</${Btn}></div>` : null}
  </${Screen}>`;
}

// ---------- dettaglio PR ----------
export function PullRequest({ rt }) {
  const r = S.prs.find((x) => x.id === rt.id);
  const [tab, setTab] = useState('notes');
  const [method, setMethod] = useState(r ? P(r.proj).settings.mergeMethod : 'squash');
  const [del, setDel] = useState(true);
  const [auto, setAuto] = useState(false);
  const [comment, setComment] = useState('');
  if (!r) return html`<${Screen} title="Pull request non trovata"><${Empty} icon="pr" title="Questa PR non esiste" /></${Screen}>`;
  if (!r.activity) r.activity = [['dependabot', 'PR aperta da dependabot', r.when], ['ci', r.ci === 'ok' ? 'Tutti i controlli sono passati' : r.ci === 'fail' ? 'Un controllo è fallito' : 'Controlli in esecuzione', '2 h fa']];
  const p = P(r.proj);
  const checks = [['tests (PHP 8.4)', '2m 41s'], ['frontend (build + lint)', '1m 12s'], ['phpstan + deptrac', '58s'], ['CodeQL', '3m 05s']].map(([n, d], i) => [n, d, r.ci === 'ok' ? 'ok' : r.ci === 'fail' && i === 1 ? 'fail' : r.ci === 'run' && i === 0 ? 'run' : 'ok']);
  const okN = checks.filter((c) => c[2] === 'ok').length;
  const notes = RELEASE_NOTES[r.pkg] || RELEASE_NOTES.default;
  const files = FILES_CHANGED[r.eco] || FILES_CHANGED.npm;
  const open_ = r.state === 'open';
  const reason = r.ci === 'fail' ? 'la CI è fallita' : r.ci === 'run' ? 'la CI è ancora in corso' : null;
  const elsewhere = S.prs.filter((x) => x.pkg === r.pkg && x.id !== r.id && x.state === 'open').concat(r.eco === 'npm' && r.kind === 'patch' ? [{ id: 'x1', proj: 'studio', fake: true }, { id: 'x2', proj: 'fattura', fake: true }] : []);
  const doMerge = () => {
    if (P(r.proj) && r.kind === 'major') { confirmDialog({ title: 'Mergiare una major?', body: r.pkg + ' ' + r.to + ' può introdurre breaking change.', okLabel: 'Mergia in ' + p.branch, onOk: () => mergePrs([r.id], { deleteBranch: del }) }); return; }
    mergePrs([r.id], { deleteBranch: del });
  };
  const stateBadge = r.state === 'merged' ? html`<${Badge} c="b-acc" icon="merge">Mergiata</${Badge}>` : r.state === 'closed' ? html`<${Badge} icon="x">Chiusa</${Badge}>` : html`<${Badge} c=${isReady(r) ? 'b-ok' : ''}>● Aperta${isReady(r) ? ' · pronta' : ''}</${Badge}>`;
  const mergeCard = html`<div class="card pad-l col" style="gap:14px">
    <h3 class="md">Mergia la pull request</h3>
    ${open_ ? html`
      <div class="col" style="gap:8px" role="radiogroup" aria-label="Metodo">
        ${[['squash', 'Squash and merge', 'Un solo commit su ' + p.branch], ['merge', 'Merge commit', 'Mantiene tutti i commit'], ['rebase', 'Rebase and merge', 'Commit riapplicati in fila']].map(([v, l, h]) => html`<button type="button" role="radio" aria-checked=${method === v} class="item solid" style=${'border-radius:14px;min-height:0;' + (method === v ? 'border:2px solid var(--accent)' : '')} onClick=${() => setMethod(v)}><span class=${'check round' + (method === v ? ' on' : '')}>${method === v ? html`<${Ic} n="check" s="s" />` : null}</span><div class="col"><span class="b">${l}</span><span class="muted sm">${h}</span></div></button>`)}
      </div>
      <div class="row between"><span class="t2">Elimina il branch dopo il merge</span><${Switch} on=${del} label="Elimina il branch dopo il merge" onChange=${setDel} /></div>
      ${reason ? html`<div class="banner" style="background:var(--warn-bg);color:var(--warn-fg)"><${Ic} n="alert" s="s" />Non mergiabile: ${reason}</div>` : null}
      <${Btn} kind="p" size="lg" w=${true} icon="merge" disabled=${!!reason} onClick=${doMerge}>Mergia in ${p.branch}</${Btn}>
      <${Btn} w=${true} onClick=${() => { setAuto(!auto); toast(auto ? 'Auto-merge disattivato' : 'Auto-merge attivo: mergia appena la CI è verde'); }}>${auto ? 'Disattiva auto-merge' : 'Attiva auto-merge'}</${Btn}>`
      : html`<div class="banner" style="background:var(--accent-soft);color:var(--accent-text)"><${Ic} n=${r.state === 'merged' ? 'merge' : 'x'} s="s" />${r.state === 'merged' ? 'Mergiata adesso in ' + p.branch : 'Chiusa senza merge'}</div><${Btn} w=${true} onClick=${() => go('dependabot')}>Torna agli aggiornamenti</${Btn}>`}
  </div>`;
  return html`<${Screen} backTo="dependabot" backLabel="Dependabot"
    titleEl=${html`<div class="row wrap" style="gap:6px">${stateBadge}<${KindBadge} k=${r.kind} /><${Badge}>dipendenza di ${r.dep}</${Badge}><${Badge}>${r.eco}</${Badge}></div>
      <h1 class="xl">Bump <span class="mono" style="font-size:.88em">${r.pkg}</span> da ${r.from} a ${r.to}</h1>
      <div class="row wrap muted" style="gap:8px"><span class="av bot" style="width:22px;height:22px;font-size:9px">DB</span><span>aperta da dependabot ${r.when} · #${r.id} ·</span><button type="button" class="btn btn-sm btn-q acc" style="padding:0 4px;height:auto" onClick=${() => go('progetto-' + p.id)}>${p.name}</button><span class="mono sm">dependabot/${r.eco}/${r.pkg} → ${p.branch}</span></div>`}
    actions=${html`<a class="btn" href=${'https://github.com/' + p.repos[0].name + '/pull/' + r.id} target="_blank" rel="noopener"><${Ic} n="ext" s="s" />Apri su GitHub</a><${Btn} icon="plus" onClick=${() => open('task', { draft: newTaskDraft({ owner: ['p', r.proj], title: 'Aggiornare ' + r.pkg + ' a ' + r.to, link: ['pr', r.id] }) })}>Crea task</${Btn}>${open_ ? html`<${Btn} kind="d" icon="x" onClick=${() => open('closePr', { id: r.id })}>Chiudi</${Btn}>` : null}`}>
    <div class="two">
      <div class="col" style="gap:18px">
        ${isPhone() ? mergeCard : null}
        <div class="card gi"><div class="row between wrap" style="padding:14px 16px 10px;gap:8px"><h3 class="md">Controlli · ${okN} su ${checks.length} riusciti</h3><${CiBadge} ci=${r.ci} /></div><div class="list">${checks.map(([n, d, c]) => html`<button type="button" class="item tight" onClick=${() => go(c === 'fail' ? 'run-905' : c === 'run' ? 'run-318' : 'run-1285')}><${Ic} n=${CI[c].i.split(' ')[0]} cls=${CI[c].c + (c === 'run' ? ' spin' : '')} /><span class="grow">CI / ${n}</span><span class="mono muted sm">${c === 'run' ? 'in corso' : d}</span><span class="acc sm">Dettagli</span></button>`)}</div></div>
        <div class="card pad-l col" style="gap:14px">
          <${Seg} value=${tab} onChange=${setTab} options=${[['notes', 'Note di rilascio'], ['files', 'File', files.length], ['compat', 'Compatibilità']]} />
          ${tab === 'notes' ? html`<div class="col fade" style="gap:10px"><h3 class="md">Novità della versione ${r.to}</h3>${notes.map((n) => html`<div class="row" style="align-items:flex-start;gap:10px"><span class="dot d-acc" style="margin-top:8px"></span><span class="t2" style="line-height:1.6">${n}</span></div>`)}</div>` : null}
          ${tab === 'files' ? html`<div class="col fade" style="gap:6px">${files.map(([f, a, d]) => html`<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><${Ic} n="copy" s="s" cls="muted" /><span class="mono sm grow ellipsis">${f}</span><span class="mono sm c-ok">+${a}</span><span class="mono sm c-fail">−${d}</span></div>`)}<div class="code" style="margin-top:6px">${'- "' + r.pkg + '": "^' + r.from + '"\n+ "' + r.pkg + '": "^' + r.to + '"'}</div></div>` : null}
          ${tab === 'compat' ? html`<div class="row fade" style="gap:18px;flex-wrap:wrap"><${Ring} p=${r.compat} c=${r.compat >= 90 ? 'var(--ok)' : r.compat >= 70 ? 'var(--warn)' : 'var(--fail)'} size=${72}>${r.compat}%</${Ring}><p class="t2 grow" style="line-height:1.6;min-width:200px">Punteggio di compatibilità di Dependabot: la percentuale di progetti che hanno fatto questo aggiornamento con la CI verde.</p></div>` : null}
        </div>
        <div class="card pad-l col" style="gap:14px"><h3 class="md">Attività</h3>
          ${r.activity.map(([who, txt, when]) => html`<div class="row">${who === 'ci' ? html`<${Ic} n=${CI[r.ci === 'run' ? 'run' : r.ci].i.split(' ')[0]} cls=${CI[r.ci].c} />` : html`<span class=${'av' + (who === 'dependabot' ? ' bot' : '')} style="width:26px;height:26px;font-size:10px">${who === 'dependabot' ? 'DB' : 'TC'}</span>`}<span class="t2 grow">${txt}</span><span class="muted sm">${when}</span></div>`)}
          <${Field} id="pr-com" label="Commento"><textarea id="pr-com" class="field" rows="3" placeholder="Scrivi un commento sulla PR…" value=${comment} onInput=${(e) => setComment(e.target.value)}></textarea></${Field}>
          <div class="row" style="justify-content:flex-end;gap:8px"><${Btn} onClick=${() => setComment('@dependabot rebase')}>@dependabot rebase</${Btn}><${Btn} kind="p" disabled=${!comment.trim()} onClick=${() => { update(() => r.activity.push(['me', comment.trim(), 'adesso'])); setComment(''); toast('Commento pubblicato'); }}>Commenta</${Btn}></div>
        </div>
      </div>
      <div class="col" style="gap:18px">
        ${isPhone() ? null : mergeCard}
        <div class="card list gi">${[['File cambiati', html`<span class="mono">${r.files}</span>`], ['Righe', html`<span class="mono"><span class="c-ok">+${r.add}</span> <span class="c-fail">−${r.del}</span></span>`], ['Conflitti', html`<span class="b c-ok">Nessuno</span>`], ['Revisione', 'Non richiesta']].map(([k, v]) => html`<div class="item tight" style="cursor:default"><span class="grow muted">${k}</span>${v}</div>`)}</div>
        ${elsewhere.length ? html`<div class="card pad col" style="gap:10px"><h3 class="md">Stesso aggiornamento altrove</h3>${elsewhere.map((x) => html`<div class="row"><${PT} p=${P(x.proj)} s="s" /><span class="grow">${P(x.proj).name}</span><${Badge} c="b-ok">CI verde</${Badge}></div>`)}${open_ && !reason ? html`<${Btn} size="sm" w=${true} onClick=${() => { mergePrs([r.id].concat(elsewhere.filter((x) => !x.fake).map((x) => x.id))); }}>Mergia in tutti e ${elsewhere.length + 1} i progetti</${Btn}>` : null}</div>` : null}
      </div>
    </div>
  </${Screen}>`;
}

export function ClosePrDlg({ id }) {
  const r = S.prs.find((x) => x.id === id);
  const [why, setWhy] = useState('ignore');
  return html`<${Modal} title=${'Chiudere la PR #' + id + '?'} icon="x" footer=${html`<${Btn} size="lg" onClick=${close}>Annulla</${Btn}><${Btn} size="lg" cls="btn-danger" onClick=${() => { close(); update(() => { r.state = 'closed'; }); toast('Pull request chiusa'); }}>Chiudi la PR</${Btn}>`}>
    <p class="t2">${r.pkg} ${r.to} non verrà mergiata.</p>
    <div class="card list gi">${[['ignore', 'Ignora questa versione', 'Dependabot riproporrà la prossima'], ['major', 'Ignora tutte le major', 'Solo patch e minor per questo pacchetto'], ['dep', 'Ignora il pacchetto', 'Nessun aggiornamento automatico']].map(([v, l, h]) => html`<button type="button" class="item" onClick=${() => setWhy(v)}><span class=${'check round' + (why === v ? ' on' : '')}>${why === v ? html`<${Ic} n="check" s="s" />` : null}</span><div class="col grow"><span class="b">${l}</span><span class="muted sm">${h}</span></div></button>`)}</div>
  </${Modal}>`;
}
