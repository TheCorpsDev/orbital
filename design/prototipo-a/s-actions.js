// GitHub Actions: elenco esecuzioni e dettaglio con job, step e log.
import { html, useState, useEffect } from './lib.js?v=70';
import { S, U, update, emit, go, open, toast, P, rerunRuns, cancelRun, CI, EVENT, newTaskDraft } from './store.js?v=70';
import { Ic, PT, Btn, IB, Badge, CiBadge, Seg, Empty, Dropdown, Ring, Bars, Pager } from './ui.js?v=70';
import { Screen, Section, isPhone } from './screen.js?v=70';
import { RunRows } from './s-project.js?v=70';
import { LOG } from './data.js?v=70';

export function Actions() {
  const [page, setPage] = useState(1);
  const [wf, setWf] = useState(''); const [ev, setEv] = useState(''); const [br, setBr] = useState(''); const [pj, setPj] = useState('');
  const [showHealth, setShowHealth] = useState(!isPhone());
  const f = U.runF || 'all';
  const all = U.scen.empty ? [] : S.runs;
  let list = all.filter((r) => (f === 'all' || r.ci === f) && (!wf || r.wf === wf) && (!ev || r.event === ev) && (!br || (br === 'main' ? r.branch === 'main' : r.branch !== 'main')) && (!pj || r.proj === pj));
  const failed = all.filter((r) => r.ci === 'fail');
  const per = 8;
  const pageList = list.slice((page - 1) * per, page * per);
  const wfs = [...new Set(all.map((r) => P(r.proj).name + ' · ' + r.wf))];
  const setFilter = (v) => { U.runF = v; setPage(1); emit(); };
  return html`<${Screen} title="GitHub Actions" sub="Esecuzioni di tutti i progetti · ultime 24 ore" backTo="oggi" backLabel="Oggi"
    actions=${failed.length ? html`<${Btn} kind="p" icon="rerun" onClick=${() => rerunRuns(failed.map((r) => r.id))}>Riesegui le ${failed.length} fallite</${Btn}>` : null}>
    <div class="kpis">
      <div class="card pad row" style="gap:14px"><${Ring} p=${92}>92%</${Ring}><div class="col"><span class="md">Riuscite</span><span class="muted sm">in 30 giorni</span></div></div>
      <button type="button" class="kpi card row" style="gap:14px;flex-direction:row;align-items:center" onClick=${() => setFilter('fail')}><${Ring} p=${failed.length ? 100 : 0} c="var(--fail)"><span class="c-fail">${failed.length}</span></${Ring}><div class="col"><span class="md">Fallite</span><span class="muted sm">${failed.filter((r) => r.branch === 'main').length} su main</span></div></button>
      <button type="button" class="kpi card row" style="gap:14px;flex-direction:row;align-items:center" onClick=${() => setFilter('run')}><${Ring} p=${40} c="var(--warn)">${all.filter((r) => r.ci === 'run').length}</${Ring}><div class="col"><span class="md">In corso</span><span class="muted sm">adesso</span></div></button>
      <div class="card pad col" style="gap:4px"><span class="muted sm">Durata media</span><span class="mono" style="font-size:24px;font-weight:700">2m 34s</span></div>
    </div>
    <${Section} title="Salute dei workflow" action=${html`<${Btn} size="sm" kind="q" onClick=${() => setShowHealth(!showHealth)}>${showHealth ? 'Nascondi' : 'Mostra'}</${Btn}>`}>
      ${showHealth ? html`<div class="g-auto" style="--min:220px;--gap:12px">${[...new Set(all.map((r) => r.proj + '|' + r.wf))].slice(0, 8).map((k) => { const [pid, w] = k.split('|'); const rs = all.filter((r) => r.proj === pid && r.wf === w); const ok = rs.filter((r) => r.ci === 'ok').length; return html`<button type="button" class="card col" style="padding:14px;gap:10px;font:inherit;color:inherit;text-align:left;cursor:pointer" onClick=${() => { setPj(pid); setWf(w); setPage(1); }}><div class="row"><${PT} p=${P(pid)} s="s" /><span class="b grow ellipsis">${P(pid).name} · ${w}</span><span class=${'dot ' + CI[rs[0].ci].d}></span></div><${Bars} s=${P(pid).bars} l=${true} /><div class="row between"><span class="muted sm">${Math.round((ok / rs.length) * 100)}% riuscite</span><span class="mono sm">${rs[0].dur}</span></div></button>`; })}</div>` : null}
    </${Section}>
    <div class=${isPhone() ? 'col' : 'row wrap'} style="gap:10px">
      <div class=${isPhone() ? 'hscroll' : ''}><${Seg} value=${f} onChange=${setFilter} options=${[['all', 'Tutte', all.length], ['fail', 'Fallite', failed.length], ['run', 'In corso', all.filter((r) => r.ci === 'run').length], ['ok', 'Riuscite', all.filter((r) => r.ci === 'ok').length]]} /></div>
      ${isPhone() ? null : html`<span class="grow"></span>`}
      <div class=${isPhone() ? 'hscroll' : 'row wrap'} style="gap:6px">
        <${Dropdown} label=${pj ? P(pj).name : 'Progetto: tutti'} items=${[{ label: 'Tutti', on: !pj, onSelect: () => setPj('') }, ...S.projects.map((p) => ({ label: p.name, on: pj === p.id, onSelect: () => { setPj(p.id); setPage(1); } }))]} />
        <${Dropdown} label=${wf ? 'Workflow: ' + wf : 'Workflow: tutti'} items=${[{ label: 'Tutti', on: !wf, onSelect: () => setWf('') }, ...[...new Set(all.map((r) => r.wf))].map((w) => ({ label: w, on: wf === w, onSelect: () => { setWf(w); setPage(1); } }))]} />
        <${Dropdown} label=${ev ? 'Evento: ' + EVENT[ev] : 'Evento: tutti'} items=${[{ label: 'Tutti', on: !ev, onSelect: () => setEv('') }, ...Object.entries(EVENT).map(([k, l]) => ({ label: l, on: ev === k, onSelect: () => { setEv(k); setPage(1); } }))]} />
        <${Dropdown} label=${br ? (br === 'main' ? 'Branch: main' : 'Altri branch') : 'Branch: tutti'} items=${[['', 'Tutti'], ['main', 'main'], ['other', 'Altri branch']].map(([v, l]) => ({ label: l, on: br === v, onSelect: () => { setBr(v); setPage(1); } }))} />
      </div>
    </div>
    ${!list.length ? html`<div class="card"><${Empty} icon="play" title="Nessuna esecuzione con questi filtri." action=${html`<${Btn} onClick=${() => { setFilter('all'); setWf(''); setEv(''); setBr(''); setPj(''); }}>Azzera filtri</${Btn}>`} /></div>`
      : isPhone() ? html`<${RunRows} runs=${pageList} />`
      : html`<div class="card tbox"><table class="tbl"><thead><tr><th>Esecuzione</th><th>Progetto</th><th>Branch</th><th>Evento</th><th>Durata</th><th>Quando</th><th style="text-align:right">Azioni</th></tr></thead><tbody>
        ${pageList.map((r) => html`<tr class="click" onClick=${() => go('run-' + r.id)}><td><div class="row"><${CiBadge} ci=${r.ci} /><span class="b">${r.wf}</span><span class="muted mono">#${r.id}</span></div><div class="muted sm ellipsis" style="max-width:340px;margin-top:2px">${r.title}</div></td><td><div class="row"><${PT} p=${P(r.proj)} s="s" />${P(r.proj).name}</div></td><td class="mono sm">${r.branch}</td><td class="muted">${EVENT[r.event]}</td><td class="mono">${r.dur}</td><td class="muted">${r.when}</td>
          <td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px"><${Btn} size="sm" onClick=${(e) => { e.stopPropagation(); go('run-' + r.id); }}>Log</${Btn}>${r.ci === 'run' ? html`<${Btn} size="sm" onClick=${(e) => { e.stopPropagation(); cancelRun(r.id); }}>Annulla</${Btn}>` : html`<${Btn} size="sm" onClick=${(e) => { e.stopPropagation(); rerunRuns([r.id]); }}>Riesegui</${Btn}>`}</div></td></tr>`)}
      </tbody></table></div>`}
    <${Pager} page=${page} total=${list.length} per=${per} onPage=${setPage} />
  </${Screen}>`;
}

function jobsFor(r) {
  const fail = r.ci === 'fail'; const run = r.ci === 'run'; const skip = r.ci === 'skip';
  const st = (x) => (skip ? 'skip' : x);
  if (r.wf === 'Deploy' || r.wf === 'Deploy production') {
    return [{ name: 'deploy', ci: st(fail ? 'fail' : run ? 'run' : 'ok'), dur: r.dur, steps: [['Set up job', 'ok'], ['Checkout', 'ok'], ['terraform init', 'ok'], [r.proj === 'infra' ? 'terraform apply' : 'Build e upload', fail ? 'fail' : run ? 'run' : 'ok'], ['Notifica', fail || run ? 'skip' : 'ok']] }];
  }
  return [
    { name: 'tests (PHP 8.4)', ci: st(fail ? 'fail' : run ? 'run' : 'ok'), dur: fail ? '4m 02s' : run ? '…' : '3m 40s', steps: [['Set up job', 'ok'], ['Composer install', 'ok'], ['Migrate', 'ok'], ['Pest (parallel)', fail ? 'fail' : run ? 'run' : 'ok']] },
    { name: 'frontend', ci: st(run ? 'run' : 'ok'), dur: '1m 20s', steps: [['Set up job', 'ok'], ['npm ci', 'ok'], ['Lint', 'ok'], ['Build', run ? 'run' : 'ok']] },
    { name: 'phpstan', ci: st('ok'), dur: '48s', steps: [['Set up job', 'ok'], ['PHPStan livello 5', 'ok'], ['Deptrac', 'ok']] },
    { name: 'deploy', ci: fail || run ? 'skip' : st('ok'), dur: fail || run ? '—' : '1m 05s', steps: [['Set up job', fail || run ? 'skip' : 'ok']] },
  ];
}
function logFor(step, st, r) {
  if (step === 'Pest (parallel)' && st === 'fail') return LOG['Pest (parallel)'];
  const base = (LOG[step] || ['Run ' + step.toLowerCase(), 'Done.']).map((t) => ['d', t]);
  if (step === 'terraform apply' && st === 'fail') return [['d', 'aws_acm_certificate.wildcard: Modifying...'], ['e', 'Error: error updating ACM Certificate: LimitExceededException'], ['w', '  with aws_acm_certificate.wildcard, on certs.tf line 12'], ['e', 'Error: Process completed with exit code 1.']];
  if (st === 'run') return base.concat([['w', 'In esecuzione…']]);
  if (st === 'ok') return base.concat([['o', '✓ completato']]);
  return [['d', 'Step saltato.']];
}

export function Run({ rt }) {
  const r = S.runs.find((x) => x.id === rt.id);
  const jobs = r ? jobsFor(r) : [];
  const firstBad = Math.max(0, jobs.findIndex((j) => j.ci === 'fail' || j.ci === 'run'));
  const [ji, setJi] = useState(firstBad);
  const job = jobs[ji] || jobs[0];
  const badStep = job ? Math.max(0, job.steps.findIndex((s) => s[1] === 'fail' || s[1] === 'run')) : 0;
  const [si, setSi] = useState(job ? (job.steps.findIndex((s) => s[1] === 'fail' || s[1] === 'run') >= 0 ? badStep : job.steps.length - 1) : 0);
  const [q, setQ] = useState('');
  const [extra, setExtra] = useState(0);
  useEffect(() => { if (!r || r.ci !== 'run') return undefined; const i = setInterval(() => setExtra((x) => x + 1), 900); return () => clearInterval(i); }, [r && r.ci]);
  if (!r) return html`<${Screen} title="Esecuzione non trovata"><${Empty} icon="play" title="Questa esecuzione non esiste" /></${Screen}>`;
  const p = P(r.proj);
  const step = job.steps[Math.min(si, job.steps.length - 1)];
  let lines = logFor(step[0], step[1], r).map((l) => (typeof l === 'string' ? ['d', l] : l));
  if (r.ci === 'run' && step[1] === 'run') lines = lines.concat(Array.from({ length: extra }, (_, i) => ['d', `  ✓ test ${i + 1} di 412 · ${(0.05 + (i % 7) * 0.03).toFixed(2)}s`]));
  const shown = q ? lines.filter((l) => l[1].toLowerCase().includes(q.toLowerCase())) : lines;
  const copy = () => { const txt = lines.map((l) => l[1]).join('\n'); try { navigator.clipboard.writeText(txt).then(() => toast('Log copiato'), () => toast('Copia non riuscita: seleziona il testo a mano', { kind: 'fail' })); } catch (e) { toast('Copia non riuscita', { kind: 'fail' }); } };
  const hl = (t) => { if (!q) return t; const i = t.toLowerCase().indexOf(q.toLowerCase()); if (i < 0) return t; return html`${t.slice(0, i)}<mark class="hl">${t.slice(i, i + q.length)}</mark>${t.slice(i + q.length)}`; };
  const failLine = lines.find((l) => l[0] === 'w');
  return html`<${Screen} backTo="actions" backLabel="Actions"
    titleEl=${html`<div class="row" style="gap:8px"><${CiBadge} ci=${r.ci} /><span class="muted mono">#${r.id}</span></div><h1 class="xl">${r.wf} · ${p.name}</h1><span class="muted"><b class="t2">${r.title}</b> · <span class="mono">${r.branch}</span> · commit <span class="mono">${r.sha}</span> · ${EVENT[r.event]} di ${r.actor} · ${r.when} · ${r.dur}</span>`}
    actions=${html`${r.ci === 'fail' ? html`<${Btn} icon="plus" onClick=${() => open('task', { draft: newTaskDraft({ owner: ['p', r.proj], title: 'Sistemare ' + r.wf + ' su ' + r.branch, desc: (failLine ? failLine[1].trim() + '\n' : '') + 'Run #' + r.id + ' · step ' + step[0], link: ['run', r.id], prio: 'high', type: 'fix' }) })}>Crea task dall'errore</${Btn}>` : null}
      ${r.ci === 'run' ? html`<${Btn} icon="x" onClick=${() => cancelRun(r.id)}>Annulla esecuzione</${Btn}>` : html`<${Btn} onClick=${() => rerunRuns([r.id])}>Riesegui tutto</${Btn}>`}
      ${r.ci === 'fail' ? html`<${Btn} kind="p" icon="rerun" onClick=${() => rerunRuns([r.id])}>Riesegui i job falliti</${Btn}>` : null}
      <a class="btn" href=${'https://github.com/' + p.repos[0].name + '/actions/runs/' + r.id} target="_blank" rel="noopener"><${Ic} n="ext" s="s" />${isPhone() ? '' : 'Apri su GitHub'}</a>`}>
    ${r.ci === 'fail' && failLine ? html`<div class="card col" style="padding:16px;gap:6px;background:var(--fail-bg);border-color:transparent"><span class="b c-fail row" style="gap:6px"><${Ic} n="alert" s="s" />${job.name} · step «${job.steps.find((s) => s[1] === 'fail')[0]}»</span><span class="t2 sm mono">${failLine[1].trim()}</span></div>` : null}
    <div class="runl">
      <div class="col" style="gap:14px">
        <div class="card gi"><div class="eyebrow" style="padding:14px 16px 6px">Job</div><div class="list">${jobs.map((j, i) => html`<button type="button" class=${'item tight' + (i === ji ? ' sel' : '')} onClick=${() => { setJi(i); const bs = j.steps.findIndex((s) => s[1] === 'fail' || s[1] === 'run'); setSi(bs >= 0 ? bs : j.steps.length - 1); setQ(''); }}><${Ic} n=${CI[j.ci].i.split(' ')[0]} cls=${CI[j.ci].c + (j.ci === 'run' ? ' spin' : '')} /><span class=${'grow' + (i === ji ? ' b' : '')}>${j.name}</span><span class="mono muted sm">${j.ci === 'skip' ? 'saltato' : j.dur}</span></button>`)}</div></div>
        <div class="card gi"><div class="eyebrow" style="padding:14px 16px 6px">Step di ${job.name}</div><div class="list">${job.steps.map(([n, st], i) => html`<button type="button" class=${'item tight' + (i === si ? ' sel' : '')} onClick=${() => { setSi(i); setQ(''); }}><${Ic} n=${CI[st].i.split(' ')[0]} s="s" cls=${CI[st].c + (st === 'run' ? ' spin' : '')} /><span class=${'grow sm' + (i === si ? ' b' : '')}>${n}</span><${Ic} n="right" s="s" cls="muted" /></button>`)}</div></div>
        <div class="card pad col" style="gap:8px"><span class="eyebrow">Artefatti</span>${r.ci === 'fail' || r.ci === 'ok' ? html`<button type="button" class="row" style="appearance:none;border:0;background:none;font:inherit;color:inherit;cursor:pointer;padding:0" onClick=${() => toast('Artefatto disponibile su GitHub')}><${Ic} n="clip" s="s" cls="muted" /><span class="mono sm grow" style="text-align:left">junit-report.xml</span><span class="muted xs">48 KB</span><${Ic} n="download" s="s" cls="acc" /></button>` : html`<span class="muted sm">Nessun artefatto</span>`}</div>
      </div>
      <div class="col" style="gap:10px;min-width:0">
        <div class="row wrap" style="gap:8px"><span class="b grow">${step[0]}</span><label class="searchbox" style="cursor:text;width:${isPhone() ? '100%' : '240px'}"><${Ic} n="search" s="s" /><input class="grow" style="border:0;background:transparent;font:inherit;color:var(--text);outline:none;min-width:0" placeholder="Cerca nel log" aria-label="Cerca nel log" value=${q} onInput=${(e) => setQ(e.target.value)} /></label><${Btn} size="sm" icon="copy" onClick=${copy}>Copia log</${Btn}></div>
        <div class="log" style="max-height:${isPhone() ? '420px' : '560px'}" aria-live=${r.ci === 'run' ? 'polite' : null}>${shown.length ? shown.map((l, i) => html`<div class=${'ln' + (l[0] === 'e' ? ' hl' : '')}><span class="n">${lines.indexOf(l) + 214}</span><span class=${l[0]}>${hl(l[1])}</span></div>`) : html`<div class="ln"><span class="d">Nessuna riga contiene «${q}».</span></div>`}${r.ci === 'run' && step[1] === 'run' ? html`<div class="ln"><span class="n"></span><span class="w"><${Ic} n="loader" s="s" cls="spin" /> in esecuzione…</span></div>` : null}</div>
      </div>
    </div>
  </${Screen}>`;
}
