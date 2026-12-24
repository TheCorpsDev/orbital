import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type TransitionEvent as ReactTransitionEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Menu, type MenuItem } from '@/components/ui/Menu'
import { useLayout } from '@/hooks/useLayout'
import { cn } from '@/lib/utils'
import { PHONE_COLS, isOwn, layoutOf, useDashboard, type LayoutItem } from '@/stores/dashboard'
import { AddWidgetDialog } from './dialogs'
import { BY, COLS_LABEL, PRESETS, colsFor, pack } from './catalog'
import { useDashboardData } from './useDashboardData'
import { BODY, LINK } from './registry'
import { Compact } from './widgets'

interface DragState {
  mode: 'move' | 'size'
  id: string
  x0: number
  y0: number
  scale: number
  ox?: number
  oy?: number
  px?: number
  py?: number
  w0?: number
  h0?: number
  raf?: number
  el: HTMLElement
}

/** Differenza in pixel sotto la quale due misure si considerano uguali: assorbe gli arrotondamenti del browser. */
const SAME_PX = 2

/** Le altezze che mancano ai widget sono rimaste le stesse? */
function sameNeed(a: Record<string, number>, b: Record<string, number>): boolean {
  const ids = Object.keys(a)
  return ids.length === Object.keys(b).length && ids.every((id) => id in b && Math.abs(a[id] - b[id]) <= SAME_PX)
}

/**
 * Griglia di widget a quadretti: si sposta, si ridimensiona, si nasconde e si aggiunge.
 * La disposizione si salva per ogni numero di colonne (4 telefono, 6 tablet, 8 desktop, 10 schermo grande).
 */
export function Dashboard({ edit, setEdit }: { edit: boolean; setEdit: (edit: boolean) => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const layoutKind = useLayout()
  const data = useDashboardData()
  const shared = useDashboard((s) => s.shared)
  const sizes = useDashboard((s) => s.sizes)
  const custom = useDashboard((s) => s.custom)
  const save = useDashboard((s) => s.save)
  const reset = useDashboard((s) => s.reset)
  const setCustom = useDashboard((s) => s.setCustom)

  const wrap = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(0)
  const [workState, setWorkState] = useState<{ cols: number; items: LayoutItem[] } | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const [leaving, setLeaving] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [need, setNeed] = useState<Record<string, number>>({})
  const [, remeasure] = useState(0)
  // I caratteri arrivano dopo il primo disegno e cambiano l'altezza dei testi: si rimisura quando sono pronti.
  const [fontsReady, setFontsReady] = useState(false)
  // Finché dati e caratteri non ci sono, la griglia prende le sue misure senza animarle: all'apertura non si muove.
  const [settled, setSettled] = useState(false)
  // «Progetti» nel percorso rimanda qui (/#progetti): si scorre fino al riquadro dei progetti.
  const { hash, pathname, search } = useLocation()
  useEffect(() => {
    if (hash !== '#progetti') return undefined
    const timer = window.setTimeout(() => {
      document.querySelector('.wdg[data-wid="projects"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      // L'indirizzo torna pulito: ricaricando la pagina non deve scorrere di nuovo fin lì.
      navigate({ pathname, search }, { replace: true })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [hash, navigate, pathname, search])
  useEffect(() => {
    void Promise.resolve(document.fonts?.ready).then(() => setFontsReady(true))
  }, [])
  const drag = useRef<DragState | null>(null)
  const [dragMode, setDragMode] = useState<'move' | 'size' | null>(null)
  /** Trasformazione del widget trascinato all'inizio del gesto: resta costante, poi il gesto la scrive a mano. */
  const [dragFrom, setDragFrom] = useState<string | null>(null)

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return undefined
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  const cols = colsFor(W || 1000)
  const gap = cols === 4 ? 10 : 14
  const cell = W ? (W - gap * (cols - 1)) / cols : 0
  const rowH = cols === 4 ? Math.max(96, Math.min(cell * 1.15, 120)) : Math.max(76, Math.min(cell, 170))
  const stepX = cell + gap
  const stepY = rowH + gap
  const work = workState && workState.cols === cols ? workState.items : null
  const setWork = (items: LayoutItem[] | null) => setWorkState(items ? { cols, items } : null)
  const layout = work ?? layoutOf({ shared, sizes, custom }, cols)
  const own = isOwn({ custom }, cols)
  const device = t(`dashboard.device.${COLS_LABEL[cols]}`)
  const vis = layout.filter((x) => !x.hidden)
  const { pos, rows } = pack(vis, cols)

  // Se a un widget manca poco spazio, la sua ultima riga si allunga quanto serve: tutti i widget
  // che finiscono su quella riga si allungano insieme e restano allineati.
  const rowAdd = new Array<number>(rows).fill(0)
  if (!edit && !dragId) {
    vis.forEach((it) => {
      const p = pos[it.id]
      const n = need[it.id] ?? 0
      if (p && n > 0) rowAdd[p.y + p.h - 1] = Math.max(rowAdd[p.y + p.h - 1], n)
    })
  }
  const rowTop = [0]
  for (let r = 0; r < rows; r += 1) rowTop.push(rowTop[r] + stepY + rowAdd[r])
  const topOf = (y: number) => rowTop[Math.min(y, rows)] ?? y * stepY
  const hOf = (p: { y: number; h: number }) => topOf(p.y + p.h) - topOf(p.y) - gap
  const height = rows ? rowTop[rows] - gap : 0

  useLayoutEffect(() => {
    const root = wrap.current
    if (!root) return undefined
    const frame = requestAnimationFrame(() => {
    const next: Record<string, number> = {}
    root.querySelectorAll<HTMLElement>('.wdg[data-wid]').forEach((el) => {
      const sc = el.querySelector<HTMLElement>('.wscroll')
      if (!sc) return
      let bottom = 0
      for (const c of Array.from(sc.children) as HTMLElement[]) bottom = Math.max(bottom, c.offsetTop + c.offsetHeight)
      if (!bottom) return
      const pb = parseFloat(getComputedStyle(sc).paddingBottom) || 0
      // L'altezza del widget è animata: quella letta adesso può essere provvisoria. Lo spazio per il contenuto si ricava
      // dall'altezza prevista senza allungamento, meno titolo e margini, che durante l'animazione non cambiano.
      const base = Number(el.dataset.base) - (el.offsetHeight - sc.clientHeight)
      const miss = Math.ceil(bottom + pb - base)
      // Il riquadro Progetti cresce sempre quanto serve: niente scorrimento interno che catturi la rotella.
      if (miss > 0 && (el.dataset.wid === 'projects' || miss <= Math.max(80, base * 0.4))) next[el.dataset.wid!] = miss
    })
    // Dopo l'allungamento resta al massimo qualche pixel di sbordo (arrotondamenti): si blocca lo scorrimento,
    // così la rotella o il trackpad non muovono il contenuto di un soffio.
    root.querySelectorAll<HTMLElement>('.wdg[data-wid] .wscroll').forEach((sc) => {
      const over = sc.scrollHeight - sc.clientHeight
      if (over > 0 && over <= 14) sc.setAttribute('data-clip', '')
      else sc.removeAttribute('data-clip')
    })
    if (!sameNeed(need, next)) setNeed(next)
    else if (data.measurable && fontsReady) setSettled(true)
    })
    return () => cancelAnimationFrame(frame)
  })

  // Anche la larghezza è animata: finita l'animazione i testi sono andati a capo diversamente e si rimisura.
  const onWidthEnd = (e: ReactTransitionEvent<HTMLElement>) => {
    const el = e.target as HTMLElement
    if (e.propertyName === 'width' && el.classList.contains('wdg') && el.querySelector('.wscroll')) remeasure((n) => n + 1)
  }

  const commit = (next: LayoutItem[], msg?: string) => {
    save(cols, next)
    setWork(null)
    if (msg) toast(msg, { duration: 1600 })
  }

  const title = (id: string) => t(`dashboard.widgets.${id}.title`)

  const startDrag = (e: ReactPointerEvent<HTMLElement>, id: string) => {
    if (!edit || e.button > 0) return
    const target = e.target as Element
    if (target.closest('.wtools') || target.closest('.wresize')) return
    if (layoutKind === 'phone' && !target.closest('.wgrip')) return
    e.preventDefault()
    const el = e.currentTarget.closest('.wdg') as HTMLElement
    const p = pos[id]
    const box = wrap.current!.getBoundingClientRect()
    drag.current = { mode: 'move', id, x0: e.clientX, y0: e.clientY, ox: p.x * stepX, oy: topOf(p.y), scale: box.width / wrap.current!.offsetWidth || 1, el }
    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      /* il tocco non si può catturare: il trascinamento continua con la finestra */
    }
    const from = `translate3d(${p.x * stepX}px,${topOf(p.y)}px,0)`
    el.style.transform = `${from} scale(1.03)`
    setDragFrom(from)
    setWork(layout.slice())
    setDragMode('move')
    setDragId(id)
  }

  const startResize = (e: ReactPointerEvent<HTMLElement>, id: string) => {
    e.preventDefault()
    e.stopPropagation()
    const el = e.currentTarget.closest('.wdg') as HTMLElement
    const p = pos[id]
    const box = wrap.current!.getBoundingClientRect()
    drag.current = { mode: 'size', id, x0: e.clientX, y0: e.clientY, w0: p.w, h0: p.h, scale: box.width / wrap.current!.offsetWidth || 1, el }
    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      /* vedi sopra */
    }
    setWork(layout.slice())
    setDragMode('size')
    setDragId(id)
  }

  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.x0) / d.scale
    const dy = (e.clientY - d.y0) / d.scale
    const cur = work ?? layout
    if (d.mode === 'size') {
      const def = BY[d.id]
      const nw = Math.max(Math.min(def.min[0], cols), Math.min(def.max[0], cols, (d.w0 ?? 1) + Math.round(dx / stepX)))
      const nh = Math.max(def.min[1], Math.min(def.max[1], (d.h0 ?? 1) + Math.round(dy / stepY)))
      const it = cur.find((x) => x.id === d.id)
      if (it && (it.w !== nw || it.h !== nh)) setWork(cur.map((x) => (x.id === d.id ? { ...x, w: nw, h: nh } : x)))
      return
    }
    d.px = (d.ox ?? 0) + dx
    d.py = (d.oy ?? 0) + dy
    if (!d.raf) {
      d.raf = requestAnimationFrame(() => {
        d.raf = 0
        d.el.style.transform = `translate3d(${d.px}px,${d.py}px,0) scale(1.03)`
      })
    }
    const gx = (d.px ?? 0) / stepX
    const gy = (d.py ?? 0) / stepY
    const base = cur.filter((x) => x.id !== d.id)
    const me = cur.find((x) => x.id === d.id)
    if (!me) return
    let best: LayoutItem[] | null = null
    let bestD = Infinity
    for (let i = 0; i <= base.length; i += 1) {
      const cand = base.slice(0, i).concat(me, base.slice(i))
      const pp = pack(cand.filter((x) => !x.hidden), cols).pos[d.id]
      const dist = (pp.x - gx) ** 2 + ((pp.y - gy) * 1.2) ** 2
      if (dist < bestD - 0.01) {
        bestD = dist
        best = cand
      }
    }
    if (best && best.map((x) => x.id).join() !== cur.map((x) => x.id).join()) setWork(best)
  }

  const onUp = () => {
    const d = drag.current
    if (!d) return
    drag.current = null
    if (d.raf) cancelAnimationFrame(d.raf)
    setDragId(null)
    setDragMode(null)
    commit(work ?? layout)
  }

  const resizeTo = (id: string, w: number, h: number) => commit(layout.map((x) => (x.id === id ? { ...x, w, h } : x)), `${title(id)} · ${w}×${h}`)
  const hide = (id: string) => {
    setLeaving(id)
    setTimeout(() => {
      setLeaving(null)
      commit(layout.map((x) => (x.id === id ? { ...x, hidden: true } : x)), t('dashboard.hidden', { title: title(id) }))
    }, 220)
  }
  const show = (id: string) => {
    const it = layout.find((x) => x.id === id)
    if (!it) return
    const rest = layout.filter((x) => x.id !== id)
    commit(rest.concat({ ...it, hidden: false }), t('dashboard.added', { title: title(id) }))
    setFresh(id)
    setTimeout(() => setFresh(null), 600)
  }
  const nudge = (id: string, dir: number) => {
    const i = layout.findIndex((x) => x.id === id)
    const visIdx = layout.map((x, k) => [x, k] as const).filter(([x]) => !x.hidden)
    const vi = visIdx.findIndex(([x]) => x.id === id)
    const target = visIdx[vi + dir]
    if (!target) return
    const next = layout.slice()
    ;[next[i], next[target[1]]] = [next[target[1]], next[i]]
    commit(next)
  }
  const sizeItems = (id: string): MenuItem[] => {
    const def = BY[id]
    const cur = pos[id]
    const opts = PRESETS.filter(([w, h]) => w >= Math.min(def.min[0], cols) && h >= def.min[1] && w <= Math.min(def.max[0], cols) && h <= def.max[1])
    return [
      { header: t('dashboard.sizeInSquares') },
      ...opts.map(([w, h]) => ({ label: `${w} × ${h}`, hint: w >= cols ? t('dashboard.fullWidth') : undefined, on: cur.w === w && cur.h === h, onSelect: () => resizeTo(id, w, h) })),
      '-',
      { label: t('dashboard.moveBefore'), icon: 'left' as const, onSelect: () => nudge(id, -1) },
      { label: t('dashboard.moveAfter'), icon: 'right' as const, onSelect: () => nudge(id, 1) },
      '-',
      { label: t('dashboard.hide'), icon: 'eye' as const, onSelect: () => hide(id) },
    ]
  }

  const hiddenItems = layout.filter((x) => x.hidden)
  const scopeItems: MenuItem[] = [
    {
      label: t('dashboard.scope.all'),
      hint: t('dashboard.scope.allHint'),
      on: !own,
      onSelect: () => {
        if (!own) return
        setCustom(cols, false)
        setWork(null)
        toast(t('dashboard.scope.allDone', { device }))
      },
    },
    {
      label: t('dashboard.scope.only', { device, cols }),
      hint: t('dashboard.scope.onlyHint'),
      on: own,
      onSelect: () => {
        if (own) return
        setCustom(cols, true)
        setWork(null)
        toast(t('dashboard.scope.onlyDone', { device }))
      },
    },
  ]

  return (
    <div className="col" style={{ gap: 14, minWidth: 0 }}>
      <div ref={wrap} className={cn('dash', !settled && 'still', edit && 'edit', dragId && 'dragging-any')} style={{ height: height + (edit ? 8 : 0) }} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onTransitionEnd={onWidthEnd}>
        {W ? (
          <>
            {dragId && dragMode === 'move' && pos[dragId] ? (
              <div className="wph" style={{ transform: `translate3d(${pos[dragId].x * stepX}px,${pos[dragId].y * stepY}px,0)`, width: pos[dragId].w * stepX - gap, height: pos[dragId].h * stepY - gap }} />
            ) : null}
            {vis.map((it, i) => {
              const p = pos[it.id]
              const def = BY[it.id]
              const Body = BODY[it.id]
              const wp = p.w * stepX - gap
              const isDrag = dragId === it.id && dragMode === 'move'
              const hp = edit || dragId ? p.h * stepY - gap : hOf(p)
              const tiny = p.w === 1 || (p.h === 1 && !['greeting', 'quick', 'summary'].includes(it.id))
              // Il widget trascinato segue il puntatore: la sua posizione la scrive il gesto, React non la tocca.
              const tr = isDrag ? dragFrom ?? undefined : `translate3d(${p.x * stepX}px,${topOf(p.y)}px,0)`
              const bodyProps = { data, w: p.w, h: p.h, wp: wp - 32, hp: hp - (def.chrome === false ? 0 : 44) - 20 }
              return (
                <div
                  key={it.id}
                  data-wid={it.id}
                  data-base={p.h * stepY - gap}
                  className={cn('wdg', isDrag && 'drag', dragId === it.id && !isDrag && 'sizing', fresh === it.id && 'fresh', leaving === it.id && 'leave')}
                  style={{ transform: tr, width: wp, height: hp, '--wi': i % 4 } as React.CSSProperties}
                  onPointerDown={(e) => startDrag(e, it.id)}
                  aria-label={t('dashboard.sizeAria', { title: title(it.id), w: p.w, h: p.h })}
                >
                  <div className={cn('wshell', def.chrome === false || tiny ? 'glass' : 'card', tiny && 'tiny')}>
                    {tiny ? (
                      <Compact id={it.id} title={title(it.id)} data={data} w={p.w} h={p.h} wp={wp} hp={hp} />
                    ) : def.chrome === false ? null : (
                      <div className="whead row">
                        <Icon name={def.icon} size="s" className="muted" />
                        <span className="b sm ellipsis grow">{title(it.id)}</span>
                        {!edit && LINK[it.id] && p.w >= 3 ? (
                          <button type="button" className="btn btn-sm btn-q acc" style={{ height: 26 }} onClick={() => navigate(LINK[it.id]!)}>
                            {t('dashboard.open')}
                          </button>
                        ) : null}
                      </div>
                    )}
                    {tiny ? null : (
                      <div className="wbody" style={def.chrome === false ? { padding: '0 10px' } : undefined}>
                        <Body {...bodyProps} />
                      </div>
                    )}
                  </div>
                  {edit ? (
                    <>
                      <button type="button" className="wgrip" aria-label={t('dashboard.dragAria', { title: title(it.id) })} title={t('dashboard.dragTitle')}>
                        <Icon name="grip" size="s" />
                      </button>
                      <div className={cn('wtools', wp < 200 && 'mini')}>
                        {wp >= 260 ? <span className="wsize mono">{p.w}×{p.h}</span> : null}
                        <Menu items={sizeItems(it.id)} align="end" width={230}>
                          <button type="button" className="ibtn" style={{ width: 30, height: 30 }} aria-label={t('dashboard.sizeAndPosition', { title: title(it.id) })}>
                            <Icon name="more" size="s" />
                          </button>
                        </Menu>
                        {wp >= 200 ? (
                          <button type="button" className="ibtn" style={{ width: 30, height: 30 }} aria-label={t('dashboard.hideWidget', { title: title(it.id) })} onClick={() => hide(it.id)}>
                            <Icon name="x" size="s" />
                          </button>
                        ) : null}
                      </div>
                      <button type="button" className="wresize" aria-label={t('dashboard.resizeAria', { title: title(it.id) })} onPointerDown={(e) => startResize(e, it.id)} />
                    </>
                  ) : null}
                </div>
              )
            })}
          </>
        ) : null}
      </div>
      {edit ? (
        <div className="bulk glass-x pop dashbar">
          <span className="b db-title">{t('dashboard.customize')}</span>
          <span className="muted sm db-hint">{layoutKind === 'phone' ? t('dashboard.hintPhone') : t('dashboard.hintDesktop')}</span>
          {cols === PHONE_COLS ? null : (
            <Menu items={scopeItems} side="top" align="center" width={290}>
              <Button variant="ghost" className="db-scope" aria-label={t('dashboard.scope.aria', { scope: own ? t('dashboard.scope.onlyShort', { device }) : t('dashboard.scope.all') })}>
                <Icon name={own ? 'monitor' : 'layers'} size="s" />
                <span className="db-scope-label">{own ? t('dashboard.scope.onlyShort', { device }) : t('dashboard.scope.all')}</span>
                <Icon name="down" size="s" className="muted" />
              </Button>
            </Menu>
          )}
          <Button onClick={() => setAdding(true)}>
            <Icon name="plus" size="s" />
            {t('dashboard.add')}
            {hiddenItems.length ? ` (${hiddenItems.length})` : ''}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              reset(cols)
              setWork(null)
              toast(own ? t('dashboard.restored') : t('dashboard.restoredAll'))
            }}
          >
            <Icon name="undo" size="s" />
            {t('dashboard.restore')}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setEdit(false)
              toast(t('dashboard.saved'))
            }}
          >
            {t('common.finish')}
          </Button>
        </div>
      ) : null}
      <AddWidgetDialog open={adding} onOpenChange={setAdding} cols={cols} own={own} hidden={hiddenItems.map((x) => x.id)} onShow={show} />
    </div>
  )
}
