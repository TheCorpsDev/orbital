// Contenitore di pagina: intestazione grande su desktop/tablet, titolo iOS o barra con «Indietro» su telefono.
import { html } from './lib.js?v=70';
import { U, S, go, back, route } from './store.js?v=70';

// L'animazione d'ingresso parte solo quando si apre una pagina (cambio di indirizzo), mai ai clic successivi.
let entered = null;
// Sezioni della stessa pagina (impostazioni, schede di un progetto, impostazioni della board) non rifanno l'ingresso.
export const pageGroup = (r) => r
  .replace(/^impostazioni(-[a-z]+)?$/, 'impostazioni')
  .replace(/^(progetto-[a-z0-9]+)(-[a-z]+)?$/, '$1')
  .replace(/^board-impostazioni.*$/, 'board-impostazioni');
export function useEnter() {
  const r = pageGroup(route());
  if (entered === r) return false;
  entered = r;
  return true;
}
import { Ic, IB } from './ui.js?v=70';

export function Screen({ title, sub, actions, backTo, backLabel, tabRoot, children, right, titleEl, wide }) {
  const enter = useEnter();
  if (U.layout === 'phone') {
    const anim = enter ? (U.swipeDir === 'none' ? '' : U.swipeDir ? ' sw-' + U.swipeDir : ' fade') : '';
    if (enter) U.swipeDir = null;
    return html`<div class=${'pscreen layer' + anim}>
      ${tabRoot ? html`<div class="ptitle"><div class="col grow" style="min-width:0">${sub ? html`<span class="muted b sm" style="text-transform:uppercase;letter-spacing:.04em">${sub}</span>` : null}<h1 class="m-title">${title}</h1></div>${right || null}</div>`
        : html`<div class="pbar glass"><button type="button" class="backbtn" onClick=${() => back(backTo || 'oggi')}><${Ic} n="left" s="l" />${backLabel || 'Indietro'}</button><span class="grow"></span>${right || null}</div>
          <div class="col" style="padding:14px 20px 0;gap:4px">${titleEl || html`<h1 class="xl">${title}</h1>`}${sub ? html`<span class="muted">${sub}</span>` : null}</div>`}
      <div class="pbody">${actions ? html`<div class="row wrap" style="gap:8px">${actions}</div>` : null}${children}</div>
    </div>`;
  }
  return html`<div class=${'page' + (enter ? ' fade' : '')}>
    <div class="page-head"><div class="col" style="gap:6px;min-width:0">${titleEl || html`<h1 class="xl">${title}</h1>`}${sub ? html`<span class="muted">${sub}</span>` : null}</div>${actions ? html`<div class="row wrap" style="gap:8px">${actions}</div>` : null}</div>
    ${children}
  </div>`;
}

export const isPhone = () => U.layout === 'phone';
export const Section = ({ title, action, children, pad }) => html`<div class="col" style="gap:10px">${title ? html`<div class="row between" style=${isPhone() ? 'padding:0 4px' : ''}><h2 class=${isPhone() ? 'sh' : 'lg'} style=${isPhone() ? 'padding:0' : ''}>${title}</h2>${action || null}</div>` : null}${children}</div>`;
