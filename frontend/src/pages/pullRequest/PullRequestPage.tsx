import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useAutoMerge, useClosePullRequest, useCommentPullRequest, useMergePullRequest, usePullRequest } from '@/api/pullRequests'
import { Screen } from '@/components/layout/Screen'
import { MergeReadyDialog } from '@/components/merge/MergeReadyDialog'
import { Badge, CiBadge, Field } from '@/components/ui/Bits'
import { CI_LOOK } from '@/components/ui/bitsData'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Chip'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Icon } from '@/components/ui/Icon'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { EmptyState, Skeleton } from '@/components/ui/States'
import { Switch } from '@/components/ui/Switch'
import { useLayout } from '@/hooks/useLayout'
import { duration, when } from '@/lib/format'
import { projectColor } from '@/lib/projectColor'
import { cn } from '@/lib/utils'
import { useTaskDialog } from '@/stores/taskDialog'
import type { MergeMethod, Outcome, PullRequestCheck } from '@/types/api'

type NotesTab = 'notes' | 'files' | 'compat'

/** Esito di un check run. */
function checkOutcome(check: PullRequestCheck): Outcome {
  if (check.status !== 'completed') return 'run'
  if (check.conclusion === 'success') return 'ok'
  if (['failure', 'timed_out', 'cancelled', 'action_required', 'startup_failure'].includes(check.conclusion ?? '')) return 'fail'
  return 'skip'
}

const CI_OUTCOME = { success: 'ok', failure: 'fail', pending: 'run', none: 'none' } as const

/** Dettaglio pull request: controlli, note di rilascio, file, attività e riquadro per il merge. */
export function PullRequestPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const phone = useLayout() === 'phone'
  const { id } = useParams()
  const prId = Number(id)
  const pr = usePullRequest(prId)
  const merge = useMergePullRequest()
  const autoMerge = useAutoMerge()
  const close = useClosePullRequest()
  const comment = useCommentPullRequest(prId)
  const openNew = useTaskDialog((s) => s.openNew)
  const [method, setMethod] = useState<MergeMethod | null>(null)
  const [deleteBranch, setDeleteBranch] = useState(true)
  const [notesTab, setNotesTab] = useState<NotesTab>('notes')
  const [text, setText] = useState('')
  const [elsewhere, setElsewhere] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [confirmMajor, setConfirmMajor] = useState(false)

  if (pr.isPending) {
    return (
      <Screen title="" backTo="/dependabot" backLabel={t('nav.dependabot')}>
        <Skeleton className="h-[140px] rounded-2xl" />
        <Skeleton className="h-[360px] rounded-2xl" />
      </Screen>
    )
  }
  if (!pr.data) {
    return (
      <Screen title={t('common.genericError')} backTo="/dependabot" backLabel={t('nav.dependabot')}>
        <EmptyState icon="pr" title={t('pr.notFound')} />
      </Screen>
    )
  }

  const p = pr.data
  const chosen = method ?? p.merge_method
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const okChecks = p.checks.filter((c) => checkOutcome(c) === 'ok').length
  const isOpen = p.state === 'open'
  const conflicts = p.mergeable_state === 'dirty'
  const reason = conflicts ? t('pr.notMergeableConflicts') : p.is_draft ? t('pr.notMergeableDraft') : null
  const title = p.is_dependabot && p.dependency && p.from ? t('pr.title', { pkg: p.dependency, from: p.from, to: p.to }) : p.title
  const project = p.repository?.project
  const projectId = p.repository?.project_id ?? project?.id
  const author = p.is_dependabot ? 'dependabot' : (p.author ?? '')
  const name = p.dependency ?? p.title

  const doMerge = () =>
    merge.mutate({ id: p.id, method: chosen, delete_branch: deleteBranch }, { onSuccess: () => toast.success(t('pr.mergeDone')), onError })

  const methods: { value: MergeMethod; label: string; hint: string }[] = [
    { value: 'squash', label: t('pr.squash'), hint: t('pr.squashHint', { base: p.base_ref }) },
    { value: 'merge', label: t('pr.mergeCommit'), hint: t('pr.mergeCommitHint') },
    { value: 'rebase', label: t('pr.rebase'), hint: t('pr.rebaseHint') },
  ]

  const stateBadge = !isOpen ? (
    p.state === 'merged' ? <Badge tone="b-acc" icon="merge">{t('pr.merged').replace('● ', '')}</Badge> : <Badge icon="x">{t('pr.closed').replace('● ', '')}</Badge>
  ) : (
    <Badge tone={p.ready_to_merge ? 'b-ok' : ''}>{p.ready_to_merge ? t('pr.openReady') : t('pr.open')}</Badge>
  )

  const mergeCard = (
    <div className="card pad-l col" style={{ gap: 14 }}>
      <h3 className="md">{t('pr.mergeTitle')}</h3>
      {isOpen ? (
        <>
          <div className="col" style={{ gap: 8 }} role="radiogroup" aria-label={t('pr.method')}>
            {methods.map((m) => (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={chosen === m.value}
                className="item solid"
                style={{ borderRadius: 14, minHeight: 0, ...(chosen === m.value ? { border: '2px solid var(--accent)' } : {}) }}
                onClick={() => setMethod(m.value)}
              >
                <span className={cn('check round', chosen === m.value && 'on')}>{chosen === m.value ? <Icon name="check" size="s" /> : null}</span>
                <div className="col">
                  <span className="b">{m.label}</span>
                  <span className="muted sm">{m.hint}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="row between">
            <span className="t2">{t('pr.deleteBranch')}</span>
            <Switch checked={deleteBranch} onCheckedChange={setDeleteBranch} label={t('pr.deleteBranch')} />
          </div>
          {reason ? (
            <div className="banner" style={{ background: 'var(--warn-bg)', color: 'var(--warn-fg)' }}>
              <Icon name="alert" size="s" />
              {t('pr.notMergeable', { reason })}
            </div>
          ) : null}
          <Button variant="primary" size="lg" className="btn-w" disabled={merge.isPending || !!reason} onClick={() => (p.update_type === 'major' ? setConfirmMajor(true) : doMerge())}>
            <Icon name="merge" size="s" />
            {t('pr.mergeBtn', { base: p.base_ref })}
          </Button>
          <Button className="btn-w" disabled={autoMerge.isPending} onClick={() => autoMerge.mutate({ id: p.id, enabled: !p.auto_merge_enabled }, { onError })}>
            {p.auto_merge_enabled ? t('pr.autoMergeOff') : t('pr.autoMergeOn')}
          </Button>
        </>
      ) : (
        <>
          <div className="banner" style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}>
            <Icon name={p.state === 'merged' ? 'merge' : 'x'} size="s" />
            {p.state === 'merged' ? t('pr.mergedBanner', { base: p.base_ref }) : t('pr.closedBanner')}
          </div>
          <Button className="btn-w" onClick={() => navigate('/dependabot')}>{t('pr.backToUpdates')}</Button>
        </>
      )}
    </div>
  )

  const timeline = [
    { who: p.is_dependabot ? 'DB' : 'PR', bot: p.is_dependabot, text: t('pr.opened', { author }), at: p.opened_at },
    ...p.comments.map((c) => ({ who: (c.author ?? '?').slice(0, 2).toUpperCase(), bot: false, text: `${c.author}: ${c.body.length > 160 ? `${c.body.slice(0, 160)}…` : c.body}`, at: c.created_at })),
  ]

  return (
    <Screen
      title=""
      backTo="/dependabot"
      backLabel={t('nav.dependabot')}
      titleEl={
        <>
          <div className="row wrap" style={{ gap: 6 }}>
            {stateBadge}
            {p.update_type ? <Badge tone={p.update_type === 'major' ? 'b-major' : p.update_type === 'minor' ? 'b-info' : ''}>{p.update_type}</Badge> : null}
            {p.repository?.name ? <Badge>{t('pr.depOf', { repo: p.repository.name })}</Badge> : null}
            {p.ecosystem ? <Badge>{p.ecosystem}</Badge> : null}
            {p.labels.filter((l) => l !== 'dependencies').map((l) => <Badge key={l}>{l}</Badge>)}
          </div>
          <h1 className="xl">{title}</h1>
          <div className="row wrap muted" style={{ gap: 8 }}>
            <span className="av bot" style={{ width: 22, height: 22, fontSize: 9 }}>{p.is_dependabot ? 'DB' : author.slice(0, 2).toUpperCase()}</span>
            <span>{t('pr.openedBy', { author, when: when(p.opened_at) })} · #{p.number} ·</span>
            {projectId ? (
              <button type="button" className="btn btn-sm btn-q acc" style={{ padding: '0 4px', height: 'auto' }} onClick={() => navigate(`/progetti/${projectId}`)}>
                {project?.name ?? p.repository?.name}
              </button>
            ) : null}
            <span className="mono sm">{p.head_ref} → {p.base_ref}</span>
          </div>
        </>
      }
      actions={
        <>
          <a className="btn" href={p.html_url} target="_blank" rel="noreferrer">
            <Icon name="ext" size="s" />
            {t('pr.openGitHub')}
          </a>
          <Button onClick={() => openNew({ project_id: projectId, pull_request_id: p.id, title, priority: p.update_type === 'major' ? 'high' : 'medium' })}>
            <Icon name="plus" size="s" />
            {t('pr.createTask')}
          </Button>
          {isOpen ? (
            <Button variant="dangerSoft" onClick={() => setConfirmClose(true)} disabled={close.isPending}>
              <Icon name="x" size="s" />
              {t('pr.close')}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="two">
        <div className="col" style={{ gap: 18 }}>
          {phone ? mergeCard : null}
          <div className="card gi">
            <div className="row between wrap" style={{ padding: '14px 16px 10px', gap: 8 }}>
              <h3 className="md">{p.checks.length ? t('pr.checks', { ok: okChecks, total: p.checks.length }) : t('pr.noChecks')}</h3>
              <CiBadge ci={CI_OUTCOME[p.ci_status]} />
            </div>
            <div className="list">
              {p.checks.map((check, i) => {
                const o = checkOutcome(check)
                const look = CI_LOOK[o]
                return (
                  <button
                    key={i}
                    type="button"
                    className="item tight"
                    onClick={() => (check.run_id ? navigate(`/actions/${check.run_id}`) : check.html_url ? window.open(check.html_url, '_blank', 'noreferrer') : undefined)}
                  >
                    <Icon name={look.icon} className={cn(look.text, o === 'run' && 'spin')} />
                    <span className="grow ellipsis">
                      {check.name} {check.app ? <span className="muted">· {check.app}</span> : null}
                    </span>
                    <span className="mono muted sm">{o === 'run' ? t('status.run').toLowerCase() : duration(check.duration_seconds)}</span>
                    <span className="acc sm">{t('pr.details')}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="card pad-l col" style={{ gap: 14 }}>
            <Segmented<NotesTab>
              value={notesTab}
              onChange={setNotesTab}
              options={[
                { value: 'notes', label: t('pr.notesTab') },
                { value: 'files', label: t('pr.filesTab'), count: p.files.length },
                { value: 'compat', label: t('pr.compatTab') },
              ]}
            />
            {notesTab === 'notes' ? (
              <div className="col fade" style={{ gap: 10 }}>
                {p.release_notes.length ? (
                  p.release_notes.map((r) => (
                    <div key={r.version} className="col" style={{ gap: 8 }}>
                      <h3 className="md">{t('pr.notes')} {r.version}</h3>
                      {r.items.map((item, i) => (
                        <div key={i} className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
                          <span className="dot d-acc" style={{ marginTop: 8 }} />
                          <span className="t2" style={{ lineHeight: 1.6 }}>{item}</span>
                        </div>
                      ))}
                    </div>
                  ))
                ) : p.body ? (
                  <pre className="t2" style={{ margin: 0, maxHeight: 420, overflow: 'auto', fontFamily: 'inherit', fontSize: 14, whiteSpace: 'pre-wrap' }}>{p.body}</pre>
                ) : (
                  <p className="muted" style={{ margin: 0 }}>{t('pr.noNotes')}</p>
                )}
              </div>
            ) : null}
            {notesTab === 'files' ? (
              <div className="col fade" style={{ gap: 6 }}>
                {p.files.map((f) => (
                  <div key={f.filename} className="row" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                    <Icon name="copy" size="s" className="muted" />
                    <span className="mono sm grow ellipsis">{f.filename}</span>
                    <span className="mono sm c-ok">+{f.additions}</span>
                    <span className="mono sm c-fail">−{f.deletions}</span>
                  </div>
                ))}
              </div>
            ) : null}
            {notesTab === 'compat' ? (
              p.compatibility_badge ? (
                <div className="row fade" style={{ gap: 18, flexWrap: 'wrap' }}>
                  <img src={p.compatibility_badge} alt={t('pr.compatTab')} style={{ height: 20 }} />
                  <p className="t2 grow" style={{ lineHeight: 1.6, minWidth: 200, margin: 0 }}>{t('pr.compatHint')}</p>
                </div>
              ) : (
                <p className="muted" style={{ margin: 0 }}>{t('pr.noCompat')}</p>
              )
            ) : null}
          </div>
          <div className="card pad-l col" style={{ gap: 14 }}>
            <h3 className="md">{t('pr.activity')}</h3>
            {timeline.map((e, i) => (
              <div key={i} className="row">
                <span className={cn('av', e.bot && 'bot')} style={{ width: 26, height: 26, fontSize: 10 }}>{e.who}</span>
                <span className="t2 grow" style={{ whiteSpace: 'pre-wrap' }}>{e.text}</span>
                <span className="muted sm">{when(e.at)}</span>
              </div>
            ))}
            <Field id="pr-com" label={t('pr.comment')}>
              <textarea id="pr-com" className="field" rows={3} placeholder={t('pr.commentPlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />
            </Field>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
              {p.is_dependabot ? <Button onClick={() => setText('@dependabot rebase')}>@dependabot rebase</Button> : null}
              <Button variant="primary" disabled={!text.trim() || comment.isPending} onClick={() => comment.mutate(text.trim(), { onSuccess: () => { setText(''); toast.success(t('pr.commented')) }, onError })}>
                {t('pr.send')}
              </Button>
            </div>
          </div>
        </div>
        <div className="col" style={{ gap: 18 }}>
          {phone ? null : mergeCard}
          <div className="card list gi">
            {[
              [t('pr.files'), <span key="f" className="mono">{p.changed_files ?? p.files.length}</span>],
              [t('pr.lines'), <span key="l" className="mono"><span className="c-ok">+{p.additions ?? 0}</span> <span className="c-fail">−{p.deletions ?? 0}</span></span>],
              [t('pr.conflicts'), <span key="c" className={cn('b', conflicts ? 'c-fail' : 'c-ok')}>{conflicts ? t('pr.conflictsYes') : t('pr.conflictsNone')}</span>],
              [t('pr.review'), t('pr.reviewNone')],
            ].map(([k, v], i) => (
              <div key={i} className="item tight" style={{ cursor: 'default' }}>
                <span className="grow muted">{k}</span>
                {v}
              </div>
            ))}
          </div>
          {p.same_update.length > 0 ? (
            <div className="card pad col" style={{ gap: 10 }}>
              <h3 className="md">{t('pr.elsewhere')}</h3>
              {p.same_update.map((other) => (
                <button key={other.id} type="button" className="row" style={{ appearance: 'none', border: 0, background: 'none', font: 'inherit', color: 'inherit', cursor: 'pointer', padding: 0, textAlign: 'left' }} onClick={() => navigate(`/pull-request/${other.id}`)}>
                  <ProjectTile name={other.repository?.project?.name ?? other.repository?.name ?? '?'} color={projectColor(other.repository)} logo={other.repository?.logo_url} size={26} radius={8} />
                  <span className="grow">{other.repository?.project?.name ?? other.repository?.name}</span>
                  <Badge tone={other.ci_status === 'success' ? 'b-ok' : ''}>
                    {other.ci_status === 'success' ? t('pr.ciGreen') : t('pr.ciOther', { status: t(`status.${other.ci_status === 'failure' ? 'fail' : 'run'}`).toLowerCase() })}
                  </Badge>
                </button>
              ))}
              {isOpen && !reason ? (
                <Button size="sm" className="btn-w" onClick={() => setElsewhere(true)}>
                  {t('pr.mergeEverywhere', { count: p.same_update.length + 1 })}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <MergeReadyDialog open={elsewhere} onOpenChange={setElsewhere} ids={[p.id, ...p.same_update.map((o) => o.id)]} />
      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title={t('pr.closeTitle', { number: p.number })}
        body={t('pr.closeBody', { name: `${name} ${p.to ?? ''}`.trim() })}
        confirmLabel={t('pr.closeBtn')}
        confirmVariant="danger"
        pending={close.isPending}
        onConfirm={() =>
          close.mutate(p.id, {
            onSuccess: () => {
              setConfirmClose(false)
              toast.success(t('pr.closed_ok'))
            },
            onError,
          })
        }
      />
      <ConfirmDialog
        open={confirmMajor}
        onOpenChange={setConfirmMajor}
        title={t('pr.majorTitle')}
        body={t('pr.majorBody', { name: `${name} ${p.to ?? ''}`.trim() })}
        confirmLabel={t('pr.mergeBtn', { base: p.base_ref })}
        confirmVariant="danger"
        pending={merge.isPending}
        onConfirm={() => {
          setConfirmMajor(false)
          doMerge()
        }}
      />
    </Screen>
  )
}
