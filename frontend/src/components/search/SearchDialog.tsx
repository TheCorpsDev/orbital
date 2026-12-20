import { isWebUrl } from '@/lib/url'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useMarkRead, useMute } from '@/api/notifications'
import { useOverview, useSyncAll } from '@/api/projects'
import { useSearch } from '@/api/search'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { useLayout } from '@/hooks/useLayout'
import { useSearchDialog } from '@/stores/search'
import { useTaskDialog } from '@/stores/taskDialog'
import { useVoiceDialog } from '@/stores/voiceDialog'
import { useTheme } from '@/stores/theme'
import type { SearchItem } from '@/types/api'
import { cn } from '@/lib/utils'

interface Entry {
  key: string
  group: string
  icon: IconName
  badge: string
  title: string
  meta: string
  run: () => void
}

const GROUP_STYLE: Record<string, [IconName, string]> = {
  projects: ['folder', 'b-acc'],
  pull_requests: ['pr', 'b-major'],
  tasks: ['board', 'b-acc'],
  runs: ['play', ''],
  issues: ['issue', 'b-info'],
}

/** Pannello di ricerca e comandi: nella finestra ⌘K e nella scheda Cerca del telefono. */
export function SearchPanel({ inDialog }: { inDialog: boolean }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const setOpen = useSearchDialog((st) => st.setOpen)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const results = useSearch(q)
  const overview = useOverview()
  const sync = useSyncAll()
  const openNew = useTaskDialog((s) => s.openNew)
  const openVoice = useVoiceDialog((s) => s.openVoice)
  const theme = useTheme()
  const markRead = useMarkRead()
  const mute = useMute()
  const dark = document.documentElement.classList.contains('dark')

  const close = () => {
    setOpen(false)
    setQ('')
    setActive(0)
  }
  const go = (url: string) => {
    close()
    if (isWebUrl(url)) window.open(url, '_blank', 'noreferrer')
    else navigate(url)
  }

  const entries = useMemo<Entry[]>(() => {
    const list: Entry[] = []
    const add = (group: keyof typeof GROUP_STYLE, items: SearchItem[]) =>
      items.forEach((item) =>
        list.push({
          key: `${group}-${item.id}`,
          group: t(`search.${group}`),
          icon: group === 'runs' ? (item.outcome === 'fail' ? 'xc' : item.outcome === 'ok' ? 'checkc' : 'loader') : GROUP_STYLE[group][0],
          badge: group === 'runs' && item.outcome === 'fail' ? 'b-fail' : GROUP_STYLE[group][1],
          title: item.title,
          meta: item.meta,
          run: () => go(item.url),
        }),
      )
    if (results.data && q.trim().length >= 2) {
      add('projects', results.data.projects)
      add('pull_requests', results.data.pull_requests)
      add('tasks', results.data.tasks)
      add('runs', results.data.runs)
      add('issues', results.data.issues)
    }
    const commands: Entry[] = [
      { key: 'cmd-merge', group: t('search.commands'), icon: 'merge', badge: 'b-ok', title: t('search.cmdMerge'), meta: t('search.cmdMergeHint', { count: overview.data?.kpis.ready_prs ?? 0 }), run: () => go('/dependabot?pronte=1') },
      { key: 'cmd-voice', group: t('search.commands'), icon: 'mic', badge: 'b-acc', title: t('search.cmdVoice'), meta: t('search.cmdVoiceHint'), run: () => { close(); openVoice() } },
      { key: 'cmd-task', group: t('search.commands'), icon: 'plus', badge: 'b-acc', title: t('search.cmdNewTask'), meta: t('search.cmdNewTaskHint'), run: () => { close(); openNew() } },
      { key: 'cmd-sync', group: t('search.commands'), icon: 'sync', badge: '', title: t('search.cmdSync'), meta: t('search.cmdSyncHint'), run: () => { close(); sync.mutate(undefined, { onSuccess: () => toast.success(t('overview.syncStarted')) }) } },
    ]
    const unread = overview.data?.counters.unread_notifications ?? 0
    commands.push(
      { key: 'cmd-read', group: t('search.commands'), icon: 'check', badge: '', title: t('search.cmdReadAll'), meta: t('search.cmdReadAllHint', { count: unread }), run: () => { close(); markRead.mutate(undefined, { onSuccess: () => toast.success(t('search.cmdReadAllDone')) }) } },
      { key: 'cmd-mute', group: t('search.commands'), icon: 'clock', badge: '', title: t('search.cmdMute'), meta: t('search.cmdMuteHint'), run: () => { close(); mute.mutate('hour', { onSuccess: () => toast.success(t('search.cmdMuteDone')) }) } },
      { key: 'cmd-theme', group: t('search.commands'), icon: 'sun', badge: '', title: dark ? t('search.cmdThemeLight') : t('search.cmdTheme'), meta: t('search.cmdThemeHint'), run: () => { theme.setPreference(dark ? 'light' : 'dark'); close() } },
    )
    // Vai a: impostazioni della board e impostazioni generali.
    const places: [string, string, string][] = [
      ['board-settings', t('search.goBoardSettings'), '/board/impostazioni'],
      ['settings', t('search.settings'), '/impostazioni'],
    ]
    for (const [key, title, url] of places) {
      commands.push({ key: `go-${key}`, group: t('search.goTo'), icon: 'right', badge: '', title, meta: url, run: () => go(url) })
    }
    const term = q.trim().toLowerCase()
    return [...list, ...commands.filter((c) => !term || `${c.title} ${c.meta}`.toLowerCase().includes(term))]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results.data, q, overview.data, dark])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, entries.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      entries[active]?.run()
    }
  }

  const groups = [...new Set(entries.map((e) => e.group))]
  const listRef = useRef<HTMLDivElement>(null)
  // La voce scelta con le frecce resta sempre visibile: l'elenco scorre per seguirla.
  useEffect(() => {
    const box = listRef.current
    const el = box?.querySelector<HTMLElement>('.item.sel')
    if (!box || !el) return
    const top = el.offsetTop
    const bottom = top + el.offsetHeight
    if (top < box.scrollTop + 32) box.scrollTop = Math.max(0, top - 32)
    else if (bottom > box.scrollTop + box.clientHeight - 8) box.scrollTop = bottom - box.clientHeight + 8
  }, [active])

  return (
    <div className="col" style={{ minHeight: 0, flex: 1 }}>
      <div className="row" style={{ padding: '14px 16px', gap: 12, borderBottom: inDialog ? '1px solid var(--line)' : undefined }}>
        <Icon name="search" size="l" className="muted" />
        <input
          autoFocus={inDialog}
          className="field"
          style={{ border: 0, background: 'transparent', height: 34, padding: 0, fontSize: 17 }}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          placeholder={t('search.placeholder')}
          aria-label={t('search.label')}
        />
        {q ? (
          <button type="button" className="ibtn q" aria-label={t('search.clear')} onClick={() => setQ('')}>
            <Icon name="x" size="s" />
          </button>
        ) : null}
        {inDialog ? <span className="kbd">esc</span> : null}
      </div>
      <div ref={listRef} className="col scroll" style={{ padding: '6px 8px 12px', gap: 2, flex: 1, position: 'relative', scrollBehavior: 'smooth' }}>
        {q.trim().length === 1 && <span className="muted sm" style={{ padding: 10 }}>{t('search.hint')}</span>}
        {q.trim().length >= 2 && results.data && entries.every((e) => e.group === t('search.commands')) && (
          <span className="muted" style={{ padding: 20, textAlign: 'center' }}>{t('search.empty', { q: q.trim() })}</span>
        )}
        {groups.map((group) => (
          <div key={group} className="col" style={{ gap: 2 }}>
            <span className="eyebrow" style={{ padding: '10px 10px 4px' }}>{group}</span>
            {entries
              .filter((e) => e.group === group)
              .map((e) => {
                const index = entries.indexOf(e)
                return (
                  <button key={e.key} type="button" className={cn('item tight', index === active && 'sel')} style={{ borderRadius: 12 }} onMouseEnter={() => setActive(index)} onClick={e.run}>
                    <span className={cn('badge', e.badge)} style={{ width: 34, height: 34, padding: 0, justifyContent: 'center', borderRadius: 10, flex: 'none' }}>
                      <Icon name={e.icon} />
                    </span>
                    <div className="col grow" style={{ minWidth: 0 }}>
                      <span className="b ellipsis">{e.title}</span>
                      <span className="muted xs ellipsis">{e.meta}</span>
                    </div>
                    {index === active ? <span className="kbd">↵</span> : null}
                  </button>
                )
              })}
          </div>
        ))}
      </div>
      {inDialog ? (
        <div className="row muted xs" style={{ padding: '10px 16px', borderTop: '1px solid var(--line)', gap: 14 }}>
          <span><span className="kbd">↑</span> <span className="kbd">↓</span> {t('search.navigate')}</span>
          <span><span className="kbd">↵</span> {t('search.open')}</span>
        </div>
      ) : null}
    </div>
  )
}

/** Finestra ⌘K: pannello di vetro in alto su desktop e tablet, foglio dal basso sul telefono. ⌘K / Ctrl+K la apre ovunque. */
export function SearchDialog() {
  const { t } = useTranslation()
  const { open, setOpen } = useSearchDialog()
  const phone = useLayout() === 'phone'
  const container = useOverlayContainer()

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOpen])

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className={cn('scrim', !phone && 'top')} style={phone ? { padding: 0, alignItems: 'flex-end' } : undefined}>
          <Dialog.Content
            aria-describedby={undefined}
            className={phone ? 'bsheet slide-u' : 'modal pop col'}
            style={phone ? { position: 'relative', width: '100%', height: '94%', maxHeight: '94%' } : { width: 'min(660px,100%)', maxHeight: '70vh', height: 560 }}
          >
            {phone && <div className="grab" />}
            <Dialog.Title className="sr-only">{t('search.label')}</Dialog.Title>
            <SearchPanel key={String(open)} inDialog />
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
