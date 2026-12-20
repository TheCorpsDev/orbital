// Issue di tutti i progetti.
import { html, useState } from './lib.js?v=70';
import { S, U, P } from './store.js?v=70';
import { Seg, Dropdown, Pager, Empty, Btn } from './ui.js?v=70';
import { Screen, isPhone } from './screen.js?v=70';
import { IssueRows } from './s-project.js?v=70';

const SORTS = [['recent', 'Più recenti'], ['commented', 'Più commentate'], ['oldest', 'Meno recenti']];

export function Issues() {
  const [f, setF] = useState('all'); const [pj, setPj] = useState(''); const [sort, setSort] = useState('recent'); const [page, setPage] = useState(1);
  const all = U.scen.allGood || U.scen.empty ? [] : S.issues;
  let list = all.filter((i) => (f === 'all' || !i.taskId) && (!pj || i.proj === pj));
  if (sort === 'commented') list = list.slice().sort((a, b) => b.comments - a.comments);
  if (sort === 'oldest') list = list.slice().reverse();
  const per = 5;
  return html`<${Screen} title="Issue" sub=${`${all.length} issue aperte · ${all.filter((i) => !i.taskId).length} non ancora collegate a un task`} backTo="oggi" backLabel="Oggi"
    actions=${html`<${Seg} value=${f} onChange=${(v) => { setF(v); setPage(1); }} options=${[['all', 'Tutte', all.length], ['free', 'Senza task', all.filter((i) => !i.taskId).length]]} /><${Dropdown} label=${pj ? 'Progetto: ' + P(pj).name : 'Progetto: tutti'} items=${[{ label: 'Tutti', on: !pj, onSelect: () => setPj('') }, ...S.projects.map((p) => ({ label: p.name, on: pj === p.id, onSelect: () => { setPj(p.id); setPage(1); } }))]} /><${Dropdown} icon="sort" label=${SORTS.find((s) => s[0] === sort)[1]} items=${SORTS.map(([v, l]) => ({ label: l, on: sort === v, onSelect: () => setSort(v) }))} />`}>
    ${list.length ? html`<${IssueRows} issues=${list.slice((page - 1) * per, page * per)} />` : html`<div class="card"><${Empty} icon="issue" title="Nessuna issue aperta." body=${f === 'free' ? 'Tutte le issue sono collegate a un task.' : null} /></div>`}
    <${Pager} page=${page} total=${list.length} per=${per} onPage=${setPage} />
  </${Screen}>`;
}
