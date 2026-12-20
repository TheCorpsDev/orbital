// Centro notifiche.
import { html, useState, useEffect } from './lib.js?v=70';
import { S, U, update, go, toast, readAll, mute, openMenu } from './store.js?v=70';
import { Ic, Btn, Seg, Empty, Switch } from './ui.js?v=70';
import { Screen, Section, isPhone } from './screen.js?v=70';
import { NotifRow } from './s-overview.js?v=70';

const KINDS = { ci: ['fail'], dep: ['major', 'ok'], issue: ['info'] };

export function Notifications() {
  const [f, setF] = useState('all');
  const list = S.notifications.filter((n) => f === 'all' || (f === 'unread' ? n.unread : KINDS[f].includes(n.kind)));
  const n = S.notifications.filter((x) => x.unread).length;
  const days = [['today', 'Oggi'], ['yesterday', 'Ieri'], ['earlier', 'Prima']];
  const muted = S.prefs.mutedUntil;
  const muteMenu = (el) => openMenu(el, muted ? [{ label: 'Riattiva', icon: 'bell', onSelect: () => mute(null) }] : [{ header: 'Silenzia' }, { label: 'Per 1 ora', icon: 'clock', onSelect: () => mute('11:42') }, { label: 'Fino a domattina', icon: 'moon', onSelect: () => mute('8:00') }], { alignRight: true, width: 220 });
  const pref = S.prefs;
  const channels = html`<div class="card pad-l col" style="gap:14px"><h3 class="md">Dove ti avvisiamo</h3>
    ${[['send', 'Telegram', pref.telegram === 'connected' ? 'CI fallita, major' : 'non attivo', pref.telegram === 'connected', 'b-info'], ['bell', 'Notifiche push', pref.push.length ? pref.push.length + ' dispositivi' : 'non attivo', pref.push.length > 0, 'b-acc'], ['mail', 'Email', pref.email === 'never' ? 'riepilogo spento' : 'riepilogo ' + (pref.email === 'daily' ? 'giornaliero' : 'settimanale'), pref.email !== 'never', '']].map(([i, l, h, on, c]) => html`<div class="row"><span class=${'badge ' + c} style="width:34px;height:34px;padding:0;justify-content:center;border-radius:10px"><${Ic} n=${i} /></span><div class="col grow"><span class="b">${l}</span><span class="muted sm">${h}</span></div><span class=${'dot ' + (on ? 'd-ok' : '')}></span></div>`)}
    <${Btn} w=${true} onClick=${() => go('impostazioni-notifiche')}>Gestisci canali</${Btn}></div>`;
  return html`<${Screen} title="Notifiche" sub=${n ? n + ' non lette' : 'Tutte lette'} backTo="oggi" backLabel="Oggi"
    actions=${html`<button type="button" class="btn" aria-haspopup="menu" onClick=${(e) => muteMenu(e.currentTarget)}><${Ic} n=${muted ? 'belloff' : 'clock'} s="s" />${muted ? 'Silenziate fino alle ' + muted : 'Silenzia'}</button>${n ? html`<${Btn} icon="check" onClick=${readAll}>Segna tutte come lette</${Btn}>` : null}<${Btn} icon="settings" onClick=${() => go('impostazioni-notifiche')}>Impostazioni</${Btn}>`}>
    <div class="col" style="gap:14px">
      <div class="col" style="gap:14px">
        <div class=${isPhone() ? 'hscroll' : ''}><${Seg} value=${f} onChange=${setF} options=${[['all', 'Tutte'], ['unread', 'Non lette', n], ['ci', 'CI'], ['dep', 'Dependabot'], ['issue', 'Issue']]} /></div>
        ${!list.length ? html`<div class="card"><${Empty} icon="bell" title="Nessuna notifica." /></div>` : null}
        ${days.map(([d, l]) => { const items = list.filter((x) => x.day === d); return items.length ? html`<span class="eyebrow">${l}</span><div class="card list gi">${items.map((x) => html`<div class="row" style="gap:0" key=${x.id}><div class="grow" style="min-width:0"><${NotifRow} n=${x} /></div>${x.unread ? html`<button type="button" class="ibtn q" style="margin-right:8px" aria-label="Segna come letta" title="Segna come letta" onClick=${() => update(() => { x.unread = false; })}><${Ic} n="check" s="s" /></button>` : null}</div>`)}</div><span class="muted xs" style="margin-top:-6px">${items.map((x) => x.via === 'telegram' ? '' : '').join('')}</span>` : null; })}
      </div>
    </div>
  </${Screen}>`;
}

// Pannello delle notifiche sotto la campanella (desktop e tablet)
export function NotifPopover() {
  const [f, setF] = useState('all');
  const list = S.notifications.filter((n) => f === 'all' || (f === 'unread' ? n.unread : KINDS[f].includes(n.kind)));
  const n = S.notifications.filter((x) => x.unread).length;
  const muted = S.prefs.mutedUntil;
  const closeIt = () => { U.notifOpen = false; update(); };
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') closeIt(); };
    const h = (e) => { if (!e.target.closest('.notifpop') && !e.target.closest('.notifbell') && !e.target.closest('.menu') && !e.target.closest('.nav')) closeIt(); };
    document.addEventListener('keydown', k);
    const t = setTimeout(() => document.addEventListener('pointerdown', h), 0);
    return () => { document.removeEventListener('keydown', k); document.removeEventListener('pointerdown', h); clearTimeout(t); };
  }, []);
  const muteMenu = (el) => openMenu(el, muted ? [{ label: 'Riattiva', icon: 'bell', onSelect: () => mute(null) }] : [{ header: 'Silenzia' }, { label: 'Per 1 ora', icon: 'clock', onSelect: () => mute('11:42') }, { label: 'Fino a domattina', icon: 'moon', onSelect: () => mute('8:00') }], { alignRight: true, width: 220 });
  const K = { fail: ['b-fail', 'xc'], major: ['b-major', 'alert'], ok: ['b-ok', 'merge'], info: ['b-info', 'issue'] };
  const via = { telegram: 'Telegram', push: 'push', email: 'email', app: 'in app' };
  const pf = S.prefs;
  const chans = [pf.telegram === 'connected' ? 'Telegram' : null, pf.push.length ? 'push' : null, pf.email !== 'never' ? 'email' : null].filter(Boolean);
  return html`<div class="notifpop glass-x pop" role="dialog" aria-label="Notifiche">
    <div class="row" style="padding:16px 14px 8px 18px;gap:6px"><h2 class="lg grow">Notifiche</h2>${n ? html`<button type="button" class="btn btn-sm btn-q" onClick=${readAll}>Segna lette</button>` : html`<span class="muted sm">Tutte lette</span>`}<button type="button" class="ibtn q" aria-haspopup="menu" aria-label=${muted ? 'Notifiche silenziate fino alle ' + muted : 'Silenzia'} title=${muted ? 'Silenziate fino alle ' + muted : 'Silenzia'} onClick=${(e) => muteMenu(e.currentTarget)}><${Ic} n=${muted ? 'belloff' : 'clock'} s="s" /></button><button type="button" class="ibtn q" aria-label="Impostazioni delle notifiche" title="Impostazioni delle notifiche" onClick=${() => { U.notifOpen = false; go('impostazioni-notifiche'); }}><${Ic} n="settings" s="s" /></button></div>
    ${muted ? html`<div class="banner" style="margin:0 14px 8px;background:var(--warn-bg);color:var(--warn-fg);padding:8px 12px"><${Ic} n="belloff" s="s" /><span class="grow sm">Silenziate fino alle ${muted}</span><button type="button" class="btn btn-sm btn-q" style="color:inherit" onClick=${() => mute(null)}>Riattiva</button></div>` : null}
    <div style="padding:0 14px 8px"><${Seg} value=${f} onChange=${setF} options=${[['all', 'Tutte'], ['unread', 'Non lette'], ['ci', 'CI'], ['dep', 'Dipendenze']]} /></div>
    <div class="col scroll" style="padding:0 6px 8px;flex:1;min-height:0">
      ${list.length ? list.map((x) => { const k = K[x.kind]; return html`<button type="button" class="item np-row" key=${x.id} onClick=${() => { update(() => { x.unread = false; }); U.notifOpen = false; const [t, v] = x.to; go(t === 'run' ? 'run-' + v : t === 'pr' ? 'pr-' + v : v); }}>
        <span class=${'badge ' + k[0]} style="width:34px;height:34px;padding:0;justify-content:center;border-radius:11px;flex:none"><${Ic} n=${k[1]} /></span>
        <div class="col grow" style="gap:2px;min-width:0"><span class=${'ellipsis' + (x.unread ? ' b' : '')}>${x.title}</span><span class="t2 sm ellipsis">${x.body}</span><span class="muted xs">${x.when} · ${via[x.via]}</span></div>
        <span class=${'dot ' + (x.unread ? 'd-acc' : '')} style="align-self:center"></span>
      </button>`; }) : html`<div class="muted" style="padding:30px;text-align:center">Nessuna notifica.</div>`}
    </div>
  </div>`;
}
