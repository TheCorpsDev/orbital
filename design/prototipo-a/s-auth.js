// Accesso, ritorno da GitHub, verifica in due passaggi, primo avvio, splash.
import { html, useState, useEffect } from './lib.js?v=70';
import { S, U, update, emit, go, open, toast, tagOf } from './store.js?v=70';
import { Ic, Tile, Mark, Btn, Badge, Check, Field, Dropdown, Switch } from './ui.js?v=70';
import { SecTags } from './s-settings.js?v=70';

export function Splash() {
  return html`<div class="layer" style="display:grid;place-items:center"><div class="col pop" style="align-items:center;gap:16px"><span class="halo" style="width:84px;height:84px;border-radius:24px;background:#2346D6;display:grid;place-items:center;box-shadow:0 20px 44px -16px #2346D6"><${Mark} size=${66} /></span><span class="md" style="font-size:20px;letter-spacing:-.02em">Orbital</span><span class="muted sm">Tutti i tuoi progetti in orbita</span></div></div>`;
}

const Hero = () => html`<div style="padding:44px;display:flex;flex-direction:column;gap:22px;background:linear-gradient(160deg,#2346D6,#1A2E9A);color:#fff;position:relative;overflow:hidden">
  <div style="position:absolute;width:380px;height:380px;border-radius:50%;border:2px solid rgba(255,255,255,.12);right:-140px;top:-120px"></div><div style="position:absolute;width:240px;height:240px;border-radius:50%;border:2px solid rgba(255,255,255,.1);right:-70px;top:-50px"></div>
  <${Mark} size=${56} />
  <h1 style="font-size:38px;font-weight:760;letter-spacing:-.03em;line-height:1.08;position:relative">Tutti i tuoi progetti, a colpo d'occhio.</h1>
  <p style="font-size:16px;line-height:1.6;color:rgba(255,255,255,.86);position:relative">Pull request, aggiornamenti Dependabot, GitHub Actions e task, raccolti per progetto e filtrabili con i tag.</p>
  <div class="row wrap" style="gap:8px;margin-top:auto">${['Merge in blocco', 'Avvisi su Telegram', 'Board per progetto'].map((t) => html`<span class="badge" style="background:rgba(255,255,255,.16);color:#fff">${t}</span>`)}</div>
</div>`;

export function Login() {
  const phone = U.layout === 'phone';
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [rem, setRem] = useState(true); const [err, setErr] = useState({}); const [forgot, setForgot] = useState(false); const [showEmail, setShowEmail] = useState(!phone);
  const submit = (e) => {
    e.preventDefault();
    const x = {};
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) x.email = "Scrivi un indirizzo email valido, per esempio nome@dominio.it.";
    if (!pw) x.pw = 'Scrivi la password.';
    setErr(x); if (Object.keys(x).length) return;
    go('verifica');
  };
  const form = html`<form class="col" style="gap:14px" onSubmit=${submit} novalidate>
    <${Field} id="l-mail" label="Email" error=${err.email}><input id="l-mail" class="field" type="email" autocomplete="username" placeholder="nome@dominio.it" value=${email} onInput=${(e) => setEmail(e.target.value)} /></${Field}>
    <${Field} id="l-pw" label="Password" error=${err.pw}><input id="l-pw" class="field" type="password" autocomplete="current-password" placeholder="••••••••" value=${pw} onInput=${(e) => setPw(e.target.value)} /></${Field}>
    <div class="row between"><label class="row" style="gap:8px;cursor:pointer"><${Check} on=${rem} label="Ricordami" onChange=${setRem} /><span class="sm">Ricordami</span></label><button type="button" class="btn btn-q btn-sm acc" onClick=${() => setForgot(!forgot)}>Password dimenticata?</button></div>
    ${forgot ? html`<div class="banner" style="background:var(--info-bg);color:var(--info-fg);font-weight:500">La password si reimposta dal server: l'accesso principale è con GitHub.</div>` : null}
    <button type="submit" class="btn btn-p btn-lg btn-w">Accedi</button>
  </form>`;
  const gh = html`<${Btn} size="lg" w=${true} cls="" onClick=${() => go('accesso-github')} label="Continua con GitHub"><${Ic} n="github" />Continua con GitHub</${Btn}>`;
  if (phone) {
    return html`<div class="layer col fade" style="padding:84px 24px calc(30px + env(safe-area-inset-bottom,0px));gap:16px;overflow:auto">
      <${Tile} size=${72} r=${22} />
      <h1 class="m-title" style="font-size:34px">Tutti i tuoi progetti in tasca.</h1>
      <p class="t2" style="font-size:16px;line-height:1.5">PR, Dependabot, Actions e task di tutti i repository che segui.</p>
      <span class="grow"></span>
      <button type="button" class="btn btn-lg btn-w" style="height:54px;background:var(--text);color:var(--bg);border-color:transparent;font-size:16px" onClick=${() => go('accesso-github')}><${Ic} n="github" />Continua con GitHub</button>
      <${Btn} size="lg" w=${true} icon="key" onClick=${() => toast('Le passkey arrivano in una prossima versione: per ora usa GitHub.')}>Usa Face ID o passkey</${Btn}>
      ${showEmail ? html`<div class="card pad col" style="gap:12px">${form}</div>` : html`<${Btn} kind="q" w=${true} cls="acc" onClick=${() => setShowEmail(true)}>Accedi con email</${Btn}>`}
      <span class="muted xs" style="text-align:center">Dopo l'accesso ti chiediamo il codice della verifica in due passaggi.</span>
    </div>`;
  }
  return html`<div class="layer" style="display:grid;place-items:center;padding:24px;overflow:auto">
    <div class="glass-x pop" style="width:min(980px,100%);border-radius:34px;display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));overflow:hidden">
      <${Hero} />
      <div style="padding:44px;display:flex;flex-direction:column;gap:16px;justify-content:center">
        <div class="col" style="gap:4px"><h2 class="xl">Accedi</h2><p class="muted">Usa l'account GitHub autorizzato.</p></div>
        <button type="button" class="btn btn-lg btn-w" style="background:var(--text);color:var(--bg);border-color:transparent" onClick=${() => go('accesso-github')}><${Ic} n="github" />Continua con GitHub</button>
        <div class="row" style="gap:12px"><hr class="hr grow" /><span class="muted sm">oppure con email</span><hr class="hr grow" /></div>
        ${form}
        <${Btn} kind="q" w=${true} icon="key" onClick=${() => toast('Le passkey arrivano in una prossima versione: per ora usa GitHub.')}>Usa Face ID o passkey</${Btn}>
        <p class="muted sm" style="text-align:center">Dopo l'accesso ti chiediamo il codice della verifica in due passaggi.</p>
      </div>
    </div>
  </div>`;
}

export function Callback() {
  const [st, setSt] = useState('redirect');
  useEffect(() => { const a = setTimeout(() => setSt('working'), 900); const b = setTimeout(() => { const r = U.scen.callback; if (r === 'ok') go('verifica'); else setSt(r); }, 2200); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  const msg = { cancelled: 'Accesso annullato su GitHub.', notAllowed: 'Questo account GitHub non è autorizzato a usare Orbital.', failed: 'Accesso con GitHub non riuscito. Riprova.' }[st];
  return html`<div class="layer" style="display:grid;place-items:center;padding:24px"><div class="card pop col" style="width:min(420px,100%);padding:32px;gap:16px;align-items:center;text-align:center">
    ${msg ? html`<span class="badge b-fail" style="width:56px;height:56px;padding:0;justify-content:center;border-radius:18px"><${Ic} n="alert" s="l" /></span><span class="md">${msg}</span><${Btn} kind="p" icon="left" onClick=${() => go('accesso')}>Torna all'accesso</${Btn}>`
      : html`<${Tile} size=${56} r=${16} /><${Ic} n="loader" s="l" cls="spin acc" /><span class="md">${st === 'redirect' ? 'Ti porto su GitHub…' : 'Accesso in corso…'}</span><span class="muted sm">${st === 'redirect' ? 'Autorizza Orbital nella pagina di GitHub' : 'Controllo che l’account sia autorizzato'}</span>`}
  </div></div>`;
}

export function TwoFactor() {
  const [code, setCode] = useState(''); const [err, setErr] = useState('');
  const submit = (e) => { e.preventDefault(); if (code.length !== 6) { setErr('Il codice ha 6 cifre.'); return; } if (code === '000000') { setErr('Codice non valido o scaduto: riprova con quello nuovo.'); return; } update((s) => { s.authed = true; }); go(S.onboarded ? '' : 'primo-avvio-1'); toast('Bentornato, ' + S.account.login); };
  return html`<div class="layer" style="display:grid;place-items:center;padding:24px"><form class="card pop col" style="width:min(420px,100%);padding:32px;gap:16px" onSubmit=${submit}>
    <span class="badge b-acc" style="width:52px;height:52px;padding:0;justify-content:center;border-radius:16px"><${Ic} n="shield" s="l" /></span>
    <div class="col" style="gap:4px"><h1 class="lg" style="font-size:24px">Verifica in due passaggi</h1><p class="muted">Inserisci il codice a 6 cifre dell'app di autenticazione.</p></div>
    <input class="field mono" style="font-size:28px;letter-spacing:.45em;text-align:center;height:62px" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label="Codice a 6 cifre" value=${code} onInput=${(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setErr(''); }} ref=${(el) => el && !el.dataset.f && (el.dataset.f = 1, setTimeout(() => el.focus(), 50))} />
    ${err ? html`<span class="c-fail sm">${err}</span>` : html`<span class="muted xs">Nel prototipo va bene qualsiasi codice tranne 000000.</span>`}
    <button type="submit" class="btn btn-p btn-lg btn-w">Verifica</button>
    <${Btn} kind="q" w=${true} onClick=${() => go('accesso')}>Ricomincia</${Btn}>
  </form></div>`;
}

const STEPS = [['Collega GitHub', 'installa la GitHub App'], ['Repository', 'scegli cosa seguire'], ['Tag', 'raggruppa i progetti'], ['Notifiche', 'Telegram ed email']];

export function Onboarding({ step }) {
  const phone = U.layout === 'phone';
  if (!U.onb) U.onb = { connected: false, connecting: false, sel: S.allRepos.slice(0, 8).map((r) => r[0]), tagOf: {}, q: '' };
  const o = U.onb;
  const next = () => go('primo-avvio-' + (step + 1));
  const finish = () => { update((s) => { s.onboarded = true; }); U.onb = null; go(''); toast('Configurazione completata'); };
  let body; let canNext = true;
  if (step === 1) {
    canNext = o.connected;
    body = html`<div class="col" style="gap:16px"><h2 class="xl">Collega GitHub</h2><p class="t2" style="line-height:1.6;max-width:560px">Installa la GitHub App di Orbital sul tuo account e scegli a quali repository può accedere. Tornerai qui automaticamente.</p>
      ${o.connected ? html`<div class="card pad row" style="gap:12px"><${Ic} n="checkc" s="l" cls="c-ok" /><div class="col"><span class="md">GitHub App installata</span><span class="muted sm">Accesso a ${S.allRepos.length} repository · webhook attivi</span></div></div>`
        : html`<${Btn} kind="p" size="lg" icon=${o.connecting ? null : 'github'} disabled=${o.connecting} onClick=${() => { o.connecting = true; emit(); setTimeout(() => { o.connecting = false; o.connected = true; emit(); toast('GitHub App collegata'); }, 1600); }}>${o.connecting ? html`<${Ic} n="loader" s="s" cls="spin" /> Collegamento della GitHub App…` : 'Installa la GitHub App'}</${Btn}>`}</div>`;
  } else if (step === 2) {
    canNext = o.sel.length > 0;
    const list = S.allRepos.filter(([n]) => n.includes(o.q.toLowerCase()));
    const tagItems = (n) => [...S.tags.map((t) => ({ label: t.name, dot: 'd-' + t.color, multi: true, on: (o.tagOf[n] || []).includes(t.id), onSelect: () => { const cur = o.tagOf[n] || []; o.tagOf[n] = cur.includes(t.id) ? cur.filter((x) => x !== t.id) : cur.concat(t.id); } })), '-', { label: '+ Nuovo tag…', onSelect: () => open('tagEdit', {}) }];
    body = html`<div class="col" style="gap:14px"><h2 class="xl">Scegli i repository da seguire</h2><p class="t2">La GitHub App ha accesso a ${S.allRepos.length} repository. Seleziona quelli che vuoi vedere e dai loro un tag.</p>
      <div class="row wrap" style="gap:8px"><label class="searchbox grow" style="cursor:text;height:40px;min-width:200px"><${Ic} n="search" s="s" /><input class="grow" style="border:0;background:transparent;font:inherit;color:var(--text);outline:none;min-width:0" placeholder="Cerca repository…" aria-label="Cerca repository" value=${o.q} onInput=${(e) => { o.q = e.target.value; emit(); }} /></label><${Btn} onClick=${() => { o.sel = o.sel.length === S.allRepos.length ? [] : S.allRepos.map((r) => r[0]); emit(); }}>${o.sel.length === S.allRepos.length ? 'Deseleziona tutti' : 'Seleziona tutti'}</${Btn}></div>
      ${phone ? html`<div class="card list gi">${list.map(([n, priv, push]) => { const on = o.sel.includes(n); return html`<div class="item" style="cursor:default;flex-wrap:wrap"><${Check} on=${on} label=${'Segui ' + n} onChange=${() => { o.sel = on ? o.sel.filter((x) => x !== n) : o.sel.concat(n); emit(); }} /><div class="col grow" style="min-width:0"><span class="mono sm b ellipsis">${n.split('/')[1]}</span><span class="muted xs">${priv ? 'privato' : 'pubblico'} · ${push}</span></div>${on ? html`<${Dropdown} label=${(o.tagOf[n] || []).length ? (o.tagOf[n].length > 1 ? o.tagOf[n].length + ' tag' : tagOf(o.tagOf[n][0]).name) : 'Tag'} items=${tagItems(n)} />` : null}</div>`; })}</div>`
        : html`<div class="card tbox"><table class="tbl"><thead><tr><th style="width:44px"></th><th>Repository</th><th>Visibilità</th><th>Ultimo push</th><th>Tag</th></tr></thead><tbody>${list.map(([n, priv, push]) => { const on = o.sel.includes(n); return html`<tr><td><${Check} on=${on} label=${'Segui ' + n} onChange=${() => { o.sel = on ? o.sel.filter((x) => x !== n) : o.sel.concat(n); emit(); }} /></td><td class="mono sm b">${n}</td><td><${Badge} icon=${priv ? 'lock' : 'globe'}>${priv ? 'Privato' : 'Pubblico'}</${Badge}></td><td class="muted">${push}</td><td>${on ? html`<${Dropdown} label=${(o.tagOf[n] || []).length ? (o.tagOf[n].length > 1 ? o.tagOf[n].length + ' tag' : tagOf(o.tagOf[n][0]).name) : 'Nessuno'} items=${tagItems(n)} />` : html`<span class="muted sm">non seguito</span>`}</td></tr>`; })}</tbody></table></div>`}
      ${!list.length ? html`<span class="muted">Nessun repository trovato.</span>` : null}
      <span class=${o.sel.length ? 't2' : 'c-fail'}>${o.sel.length ? html`<b>${o.sel.length} repository selezionati</b> · potrai cambiarli quando vuoi dalle impostazioni` : 'Seleziona almeno un repository per continuare.'}</span></div>`;
  } else if (step === 3) {
    body = html`<div class="col" style="gap:14px"><h2 class="xl">Raggruppa i progetti</h2><${SecTags} /></div>`;
  } else {
    body = html`<div class="col" style="gap:14px"><h2 class="xl">Notifiche</h2><p class="t2" style="line-height:1.6">Telegram, notifiche push ed email di riepilogo si configurano da Impostazioni › Notifiche. Puoi farlo anche più tardi.</p>
      <div class="card list gi"><div class="item" style="cursor:default"><${Ic} n="send" cls="acc" /><div class="col grow"><span class="b">Telegram</span><span class="muted sm">${S.prefs.telegram === 'connected' ? 'Collegato' : 'CI fallita e nuove major sul telefono'}</span></div>${S.prefs.telegram === 'connected' ? html`<${Badge} c="b-ok">Collegato</${Badge}>` : html`<${Btn} size="sm" kind="p" onClick=${() => open('telegram', {})}>Collega</${Btn}>`}</div>
        <div class="item" style="cursor:default"><${Ic} n="bell" cls="acc" /><div class="col grow"><span class="b">Notifiche push su questo dispositivo</span></div><${Switch} on=${S.prefs.pushHere} label="Notifiche push" onChange=${(v) => { update((s) => { s.prefs.pushHere = v; }); toast(v ? 'Notifiche push attivate' : 'Notifiche push disattivate'); }} /></div></div></div>`;
  }
  const stepper = html`<div class=${phone ? 'row' : 'stepper'} style=${phone ? 'gap:6px' : ''}>${STEPS.map(([t, h], i) => { const n = i + 1; const cls = n === step ? ' on' : n < step ? ' done' : ''; return phone ? html`<span style=${'flex:1;height:5px;border-radius:9px;background:' + (n <= step ? 'var(--accent)' : 'var(--track)')}></span>` : html`<button type="button" class=${'step' + cls} style="appearance:none;border:0;font:inherit;color:inherit;text-align:left;cursor:pointer;background:none" onClick=${() => n < step && go('primo-avvio-' + n)}><span class="num">${n < step ? html`<${Ic} n="check" s="s" />` : n}</span><div class="col"><span class="b">${n < step && n === 1 ? 'GitHub App installata' : t}</span><span class="muted sm">${h}</span></div></button>`; })}</div>`;
  return html`<div class="layer" style="display:flex;flex-direction:column;height:100%;overflow:auto">
    <header class="row" style=${'padding:' + (phone ? '56px 20px 10px' : '20px 28px') + ';gap:12px'}><${Tile} size=${32} /><span class="md">Configurazione iniziale</span><span class="grow"></span><span class="muted sm">${step} di 4</span></header>
    <div style=${phone ? 'padding:0 20px 120px;display:flex;flex-direction:column;gap:18px' : 'flex:1;display:grid;grid-template-columns:280px minmax(0,1fr);gap:28px;padding:10px 28px 28px;max-width:1280px;width:100%;margin:0 auto'}>
      ${phone ? stepper : html`<div class="card pad col" style="gap:8px;align-self:start"><span class="eyebrow" style="padding:4px 8px">Passaggi</span>${stepper}</div>`}
      <div class="col fade" style="gap:20px;min-width:0" key=${step}>${body}
        <div class="row" style="gap:10px;border-top:1px solid var(--line);padding-top:16px">${step > 1 ? html`<${Btn} size="lg" icon="left" onClick=${() => go('primo-avvio-' + (step - 1))}>Indietro</${Btn}>` : null}<span class="grow"></span>${step < 4 ? html`<${Btn} size="lg" kind="p" disabled=${!canNext} onClick=${next}>Continua</${Btn}>` : html`<${Btn} size="lg" kind="p" onClick=${finish}>Fine</${Btn}>`}</div>
      </div>
    </div>
  </div>`;
}
