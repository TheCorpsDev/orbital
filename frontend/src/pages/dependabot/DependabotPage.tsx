import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useGroups } from '@/api/groups'
import { useIgnoreVersion, useMergePullRequest, usePullRequests, useRebase } from '@/api/pullRequests'
import { Screen } from '@/components/layout/Screen'
import { Badge, Check, CiBadge } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { Chip, Segmented } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { DropdownButton, Menu } from '@/components/ui/Menu'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { EmptyState, RowsSkeleton } from '@/components/ui/States'
import { useLayout } from '@/hooks/useLayout'
import { projectColor } from '@/lib/projectColor'
import { when } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useFilters } from '@/stores/filters'
import { useMergeDialog } from '@/stores/mergeDialog'
import { useTaskDialog } from '@/stores/taskDialog'
import type { PullRequest } from '@/types/api'

type View = 'pkg' | 'repo'
type Kind = 'all' | 'ready' | 'patch' | 'minor' | 'major' | 'security'
type Ci = 'all' | 'success' | 'failure' | 'pending'

const CI_OUTCOME = { success: 'ok', failure: 'fail', pending: 'run', none: 'none' } as const
const plain = { appearance: 'none', border: 0, background: 'none', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer', padding: 0 } as const

/** Centro Dependabot: aggiornamenti raggruppati per progetto o pacchetto, con selezione e merge in blocco. */
export function DependabotPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const phone = useLayout() === 'phone'
  const [params] = useSearchParams()
  const groups = useGroups()
  const groupIds = useFilters((s) => s.groupIds)
  const toggleGroup = useFilters((s) => s.toggleGroup)
  const setGroup = useFilters((s) => s.setGroup)
  const repoFilter = params.get('progetto') ? Number(params.get('progetto')) : undefined
  const prs = usePullRequests({ dependabot: true, projectId: repoFilter })
  const merge = useMergePullRequest()
  const rebase = useRebase()
  const ignore = useIgnoreVersion()
  const openNew = useTaskDialog((s) => s.openNew)
  const openMerge = useMergeDialog((s) => s.openMerge)

  const [view, setView] = useState<View>('repo')
  // Gruppi chiusi, per vista: le chiavi di «per pacchetto» e «per progetto» non si confondono.
  const [closed, setClosed] = useState<Set<string>>(new Set())
  const [kind, setKind] = useState<Kind>((params.get('tipo') as Kind) || 'all')
  const [ci, setCi] = useState<Ci>('all')
  const [ecosystems, setEcosystems] = useState<string[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [preselected, setPreselected] = useState(false)

  const all = useMemo(
    () => (prs.data ?? []).filter((pr) => groupIds.length === 0 || (pr.repository?.groups ?? []).some((g) => groupIds.includes(g.id))),
    [prs.data, groupIds],
  )
  const isSecurity = (pr: PullRequest) => pr.labels.includes('security')
  const matchesKind = (pr: PullRequest, k: Kind) => (k === 'all' ? true : k === 'ready' ? pr.ready_to_merge : k === 'security' ? isSecurity(pr) : pr.update_type === k)
  const visible = all.filter(
    (pr) =>
      matchesKind(pr, kind) &&
      (ci === 'all' || pr.ci_status === ci || (ci === 'pending' && pr.ci_status === 'none')) &&
      (ecosystems.length === 0 || (pr.ecosystem && ecosystems.includes(pr.ecosystem))),
  )
  const ready = all.filter((pr) => pr.ready_to_merge)

  // ?pronte=1 (da Panoramica): seleziona subito le pronte.
  if (!preselected && params.get('pronte') && prs.data) {
    setPreselected(true)
    setSelected(new Set(ready.map((pr) => pr.id)))
  }

  const keyOf = (pr: PullRequest) => (view === 'pkg' ? (pr.dependency ?? pr.title) : (pr.repository?.project?.name ?? pr.repository?.name ?? '—'))
  const sections = [...new Set(visible.map(keyOf))].map((key) => ({ key, items: visible.filter((pr) => keyOf(pr) === key) }))
  const allClosed = sections.length > 0 && sections.every((s) => closed.has(`${view}:${s.key}`))
  const ecoList = [...new Set(all.map((pr) => pr.ecosystem).filter(Boolean))] as string[]
  const filtered = kind !== 'all' || ci !== 'all' || ecosystems.length > 0 || groupIds.length > 0

  const toggle = (id: number) =>
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const selection = all.filter((pr) => selected.has(pr.id))
  const notReady = selection.filter((pr) => !pr.ready_to_merge).length
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const projectName = (pr: PullRequest) => pr.repository?.project?.name ?? pr.repository?.name ?? '—'

  const rowAction = (pr: PullRequest): { label: string; kind: 'ok' | 'secondary'; run: () => void } => {
    if (pr.update_type === 'major') {
      return { label: t('dependabot.action_task'), kind: 'secondary', run: () => openNew({ project_id: pr.repository?.project_id, pull_request_id: pr.id, title: pr.title, priority: 'high' }) }
    }
    if (pr.ci_status === 'success') {
      return { label: t('dependabot.action_merge'), kind: 'ok', run: () => merge.mutate({ id: pr.id, delete_branch: true }, { onSuccess: () => toast.success(t('pr.mergeDone')), onError }) }
    }
    if (pr.ci_status === 'failure') return { label: t('overview.seeError'), kind: 'secondary', run: () => navigate(`/pull-request/${pr.id}`) }
    return { label: t('dependabot.action_rebase'), kind: 'secondary', run: () => rebase.mutate([pr.id], { onSuccess: () => toast.success(t('dependabot.rebaseDone')), onError }) }
  }

  const kinds: [Kind, string][] = [
    ['all', t('dependabot.all')],
    ['ready', t('dependabot.ready')],
    ['patch', 'Patch'],
    ['minor', 'Minor'],
    ['major', 'Major'],
    ['security', t('dependabot.security')],
  ]
  const ciLabel = { all: t('dependabot.ciAll').toLowerCase(), success: t('dependabot.ciGreen').toLowerCase(), failure: t('dependabot.ciFail').toLowerCase(), pending: t('dependabot.ciRun').toLowerCase() }[ci]
  const reset = () => {
    setKind('all')
    setCi('all')
    setEcosystems([])
    setGroup(null)
  }

  return (
    <Screen
      title={t('dependabot.title')}
      backTo="/"
      backLabel={t('nav.today')}
      sub={all.length ? t('dependabot.subtitle', { total: all.length, projects: new Set(all.map((pr) => pr.repository?.project_id)).size, ready: ready.length }) : t('dependabot.empty')}
      actions={
        <>
          <Segmented
            full={false}
            value={view}
            onChange={(v) => {
              setView(v)
              setClosed(new Set())
            }}
            options={[
              { value: 'repo', label: t('dependabot.byProject') },
              { value: 'pkg', label: t('dependabot.byPackage') },
            ]}
          />
          {ready.length ? (
            <Button onClick={() => setSelected(new Set(ready.map((pr) => pr.id)))}>
              <Icon name="check" size="s" />
              {t('dependabot.selectReady', { count: ready.length })}
            </Button>
          ) : null}
        </>
      }
    >
      <div className={phone ? 'hscroll' : 'row wrap'} style={{ gap: 6 }}>
        {kinds.map(([value, label]) => (
          <Chip key={value} pressed={kind === value} onClick={() => setKind(value)}>
            {label} <span className="n">{all.filter((pr) => matchesKind(pr, value)).length}</span>
          </Chip>
        ))}
        {phone ? null : <span className="grow" />}
        <DropdownButton
          icon="filter"
          label={t('dependabot.ciFilter', { value: ciLabel })}
          items={([['all', t('dependabot.ciAll')], ['success', t('dependabot.ciGreen')], ['failure', t('dependabot.ciFail')], ['pending', t('dependabot.ciRun')]] as [Ci, string][]).map(([v, l]) => ({ label: l, on: ci === v, onSelect: () => setCi(v) }))}
        />
        <DropdownButton
          icon="layers"
          label={ecosystems.length ? t('dependabot.ecosystems', { list: ecosystems.join(', ') }) : t('dependabot.ecosystem')}
          items={ecoList.map((e) => ({ label: e, multi: true, keep: true, on: ecosystems.includes(e), onSelect: () => setEcosystems(ecosystems.includes(e) ? ecosystems.filter((x) => x !== e) : [...ecosystems, e]) }))}
        />
        <DropdownButton
          icon="tag"
          label={groupIds.length ? (groups.data ?? []).filter((g) => groupIds.includes(g.id)).map((g) => g.name).join(', ') : t('dependabot.tags')}
          items={(groups.data ?? []).map((g) => ({ label: g.name, dot: `d-${g.color}`, multi: true, keep: true, on: groupIds.includes(g.id), onSelect: () => toggleGroup(g.id) }))}
        />
        {sections.length > 0 ? (
          <Button size="sm" variant="ghost" onClick={() => setClosed(allClosed ? new Set() : new Set(sections.map((s) => `${view}:${s.key}`)))}>
            {allClosed ? t('dependabot.expandAll') : t('dependabot.collapseAll')}
          </Button>
        ) : null}
      </div>

      {prs.isPending ? (
        <section className="card gi"><RowsSkeleton rows={6} /></section>
      ) : sections.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="bot"
            title={t('dependabot.empty')}
            body={t('dependabot.emptyBody')}
            action={filtered ? <Button onClick={reset}>{t('dependabot.resetFilters')}</Button> : undefined}
          />
        </div>
      ) : (
        sections.map(({ key, items }) => {
          const first = items[0]
          const id = `${view}:${key}`
          const isClosed = closed.has(id)
          const groupReady = items.filter((pr) => pr.ready_to_merge)
          return (
            <div key={key} className="card gi">
              <div className="row" style={{ padding: '12px 14px', gap: 10 }}>
                <button
                  type="button"
                  className="row grow"
                  style={{ ...plain, gap: 10, minWidth: 0 }}
                  aria-expanded={!isClosed}
                  aria-label={t('dependabot.toggleGroup', { name: key })}
                  onClick={() =>
                    setClosed((c) => {
                      const next = new Set(c)
                      if (next.has(id)) next.delete(id)
                      else next.add(id)
                      return next
                    })
                  }
                >
                  <Icon name={isClosed ? 'right' : 'down'} size="s" className="muted" />
                  {view === 'pkg' ? <Icon name="box" className="muted" /> : <ProjectTile name={key} color={projectColor(first.repository)} logo={first.repository?.logo_url} size={26} radius={8} />}
                  <span className={cn('md ellipsis', view === 'pkg' && 'mono')}>{key}</span>
                  <span className="muted sm">{items.length}</span>
                </button>
                {groupReady.length ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      const ids = groupReady.map((pr) => pr.id)
                      const allIn = ids.every((i) => selected.has(i))
                      setSelected((s) => {
                        const next = new Set(s)
                        ids.forEach((i) => (allIn ? next.delete(i) : next.add(i)))
                        return next
                      })
                    }}
                  >
                    {t('dependabot.selectGroup')}
                  </Button>
                ) : null}
              </div>
              {isClosed ? null : (
                <div className="list" style={{ borderTop: '1px solid var(--line)' }}>
                  {items.map((pr) => {
                    const action = rowAction(pr)
                    const on = selected.has(pr.id)
                    const name = pr.dependency ?? pr.title
                    return (
                      <div key={pr.id} className={cn('item', on && 'sel')} style={{ cursor: 'default', flexWrap: 'wrap', gap: 10 }}>
                        <Check on={on} label={t('dependabot.select', { pkg: name, repo: projectName(pr) })} onChange={() => toggle(pr.id)} />
                        {view === 'pkg' ? <ProjectTile name={projectName(pr)} color={projectColor(pr.repository)} logo={pr.repository?.logo_url} size={26} radius={8} /> : null}
                        <button type="button" className="col grow" style={{ ...plain, minWidth: 140 }} onClick={() => navigate(`/pull-request/${pr.id}`)}>
                          <span className="b mono ellipsis">{view === 'pkg' ? projectName(pr) : name}</span>
                          <span className="muted sm">
                            #{pr.number} · {pr.ecosystem ?? '—'} · {when(pr.opened_at)}
                            {phone && pr.from ? ` · ${pr.from} → ${pr.to}` : ''}
                          </span>
                        </button>
                        {phone || !pr.from ? null : (
                          <span className="mono sm">
                            {pr.from} <span className="muted">→</span> <b>{pr.to}</b>
                          </span>
                        )}
                        {pr.update_type ? <Badge tone={pr.update_type === 'major' ? 'b-major' : pr.update_type === 'minor' ? 'b-info' : ''}>{pr.update_type}</Badge> : null}
                        <CiBadge ci={CI_OUTCOME[pr.ci_status]} short={phone} />
                        <Button size="sm" variant={action.kind === 'ok' ? 'ok' : 'secondary'} onClick={action.run}>
                          {action.label}
                        </Button>
                        <Menu
                          align="end"
                          width={230}
                          items={[
                            { label: t('dependabot.openDetail'), icon: 'right', onSelect: () => navigate(`/pull-request/${pr.id}`) },
                            { label: t('dependabot.action_rebase'), icon: 'branch', onSelect: () => rebase.mutate([pr.id], { onSuccess: () => toast.success(t('dependabot.rebaseDone')), onError }) },
                            { label: t('dependabot.ignoreVersion'), icon: 'skip', onSelect: () => ignore.mutate([pr.id], { onSuccess: () => toast.success(t('dependabot.ignoreDone')), onError }) },
                            { label: t('dependabot.createTask'), icon: 'board', onSelect: () => openNew({ project_id: pr.repository?.project_id, pull_request_id: pr.id, title: pr.title }) },
                            '-',
                            { label: t('dependabot.openOnGitHub'), icon: 'ext', onSelect: () => window.open(pr.html_url, '_blank', 'noreferrer') },
                          ]}
                        >
                          <button type="button" className="ibtn q" aria-label={t('dependabot.moreActions', { pkg: name })}>
                            <Icon name="more" />
                          </button>
                        </Menu>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })
      )}

      {selection.length > 0 && (
        <div className="bulk glass-x pop" style={phone ? { bottom: 'calc(16px + env(safe-area-inset-bottom,0px))' } : undefined}>
          <span className="b">{t('dependabot.selected', { count: selection.length })}</span>
          <span className="muted sm">{notReady ? t('dependabot.selNoteMixed', { count: notReady }) : t('dependabot.selNoteReady')}</span>
          <Button variant="ghost" onClick={() => setSelected(new Set())}>{t('dependabot.cancel')}</Button>
          <Button onClick={() => rebase.mutate(selection.map((pr) => pr.id), { onSuccess: () => { toast.success(t('dependabot.rebaseDone')); setSelected(new Set()) }, onError })}>
            {t('dependabot.rebase')}
          </Button>
          <Button onClick={() => ignore.mutate(selection.map((pr) => pr.id), { onSuccess: () => { toast.success(t('dependabot.ignoreDone')); setSelected(new Set()) }, onError })}>
            {t('dependabot.ignore')}
          </Button>
          <Button
            variant="primary"
            disabled={selection.length === notReady}
            onClick={() => {
              openMerge({ ids: selection.filter((pr) => pr.ready_to_merge).map((pr) => pr.id) })
            }}
          >
            <Icon name="merge" size="s" />
            {t('dependabot.merge', { count: selection.length - notReady })}
          </Button>
        </div>
      )}
    </Screen>
  )
}
