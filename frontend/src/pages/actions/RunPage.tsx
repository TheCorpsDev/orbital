import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Trans, useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useCancelRun, useJobLog, useRerun, useRun } from '@/api/runs'
import { Screen } from '@/components/layout/Screen'
import { CiBadge } from '@/components/ui/Bits'
import { CI_LOOK } from '@/components/ui/bitsData'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { EmptyState, Skeleton } from '@/components/ui/States'
import { useLayout } from '@/hooks/useLayout'
import { duration, fileSize, when } from '@/lib/format'
import { useEventLabel } from '@/lib/events'
import { cn } from '@/lib/utils'
import { useTaskDialog } from '@/stores/taskDialog'

/** Colore di una riga del log: errori in rosso (e evidenziati), avvisi in giallo, successi in verde. */
function lineKind(text: string): 'e' | 'w' | 'o' | 'd' {
  if (/error|fail|✕|FAILED/i.test(text)) return 'e'
  if (/warn/i.test(text)) return 'w'
  if (/✓|passed|success/i.test(text)) return 'o'
  return 'd'
}

/** Dettaglio esecuzione: job e step a sinistra, log dello step scelto a destra. */
export function RunPage() {
  const { t } = useTranslation()
  const phone = useLayout() === 'phone'
  const { id } = useParams()
  const runId = Number(id)
  const run = useRun(runId)
  const rerun = useRerun()
  const cancel = useCancelRun()
  const openNew = useTaskDialog((s) => s.openNew)
  const eventLabel = useEventLabel()
  const [jobId, setJobId] = useState<number | null>(null)
  const [stepNo, setStepNo] = useState<number | null>(null)
  const [search, setSearch] = useState('')

  const jobs = run.data?.jobs ?? []
  const currentJob = jobs.find((j) => j.id === jobId) ?? jobs.find((j) => j.outcome === 'fail' || j.outcome === 'run') ?? jobs[0]
  const log = useJobLog(runId, currentJob?.id ?? null, currentJob?.outcome === 'run')
  const steps = useMemo(() => log.data ?? [], [log.data])
  const bad = steps.find((s) => s.outcome === 'fail' || s.outcome === 'run')
  const step = steps.find((s) => s.number === stepNo) ?? bad ?? steps[steps.length - 1]
  const term = search.trim().toLowerCase()
  const lines = step ? step.lines : []
  const shown = term ? lines.filter((l) => l.text.toLowerCase().includes(term)) : lines

  if (run.isPending) {
    return (
      <Screen title="" backTo="/actions" backLabel={t('nav.actions')}>
        <Skeleton className="h-[120px] rounded-2xl" />
        <Skeleton className="h-[420px] rounded-2xl" />
      </Screen>
    )
  }
  if (!run.data) {
    return (
      <Screen title={t('common.genericError')} backTo="/actions" backLabel={t('nav.actions')}>
        <EmptyState icon="play" title={t('common.genericError')} />
      </Screen>
    )
  }

  const r = run.data
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const copy = async () => {
    const text = lines.map((l) => l.text).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      toast.success(t('run.copied'))
    } catch {
      toast.error(t('run.copyFailed'))
    }
  }
  const failedStep = steps.find((s) => s.outcome === 'fail')
  const failLine = failedStep?.lines.find((l) => lineKind(l.text) === 'e') ?? failedStep?.lines[failedStep.lines.length - 1]
  const project = r.repository?.project?.name ?? r.repository?.name
  const mark = (text: string) => {
    if (!term) return text
    const i = text.toLowerCase().indexOf(term)
    if (i < 0) return text
    return (
      <>
        {text.slice(0, i)}
        <mark className="hl">{text.slice(i, i + term.length)}</mark>
        {text.slice(i + term.length)}
      </>
    )
  }

  return (
    <Screen
      title=""
      backTo="/actions"
      backLabel={t('nav.actions')}
      titleEl={
        <>
          <div className="row" style={{ gap: 8 }}>
            <CiBadge ci={r.outcome} />
            <span className="muted mono">#{r.run_number}</span>
          </div>
          <h1 className="xl">{r.workflow} · {project}</h1>
          <span className="muted">
            <b className="t2">{r.title}</b> ·{' '}
            <Trans
              i18nKey="run.meta"
              values={{ workflow: r.workflow, status: t(`run.st_${r.outcome}`), branch: r.branch, sha: r.sha.slice(0, 7), event: eventLabel(r.event), actor: r.actor ?? '—', when: when(r.started_at), duration: duration(r.duration_seconds) }}
              components={[<span key="w" className="mono" />, <span key="b" className="mono" />, <span key="s" className="mono" />]}
            />
          </span>
        </>
      }
      actions={
        <>
          {r.outcome === 'fail' ? (
            <Button
              onClick={() =>
                openNew({
                  project_id: r.repository?.project_id,
                  title: t('run.taskTitle', { workflow: r.workflow, branch: r.branch }),
                  priority: 'high',
                  description: [r.html_url, failedStep ? `\n${failedStep.name}:\n${failedStep.lines.slice(-15).map((l) => l.text).join('\n')}` : ''].join(''),
                })
              }
            >
              <Icon name="plus" size="s" />
              {t('run.createTask')}
            </Button>
          ) : null}
          {r.outcome === 'run' ? (
            <Button onClick={() => cancel.mutate(r.id, { onSuccess: () => toast.success(t('actions.cancelDone')), onError })}>
              <Icon name="x" size="s" />
              {t('run.cancel')}
            </Button>
          ) : (
            <Button onClick={() => rerun.mutate({ ids: [r.id] }, { onSuccess: () => toast.success(t('actions.rerunDone')), onError })}>{t('run.rerunAll')}</Button>
          )}
          {r.outcome === 'fail' ? (
            <Button variant="primary" onClick={() => rerun.mutate({ ids: [r.id], failed_only: true }, { onSuccess: () => toast.success(t('actions.rerunDone')), onError })}>
              <Icon name="rerun" size="s" />
              {t('run.rerunFailed')}
            </Button>
          ) : null}
          <a className="btn" href={r.html_url} target="_blank" rel="noreferrer" aria-label={t('run.openGitHub')}>
            <Icon name="ext" size="s" />
            {phone ? '' : t('run.openGitHub')}
          </a>
        </>
      }
    >
      {r.outcome === 'fail' && failLine && failedStep ? (
        <div className="card col" style={{ padding: 16, gap: 6, background: 'var(--fail-bg)', borderColor: 'transparent' }}>
          <span className="b c-fail row" style={{ gap: 6 }}>
            <Icon name="alert" size="s" />
            {currentJob?.name} · {t('run.stepQuoted', { name: failedStep.name })}
          </span>
          <span className="t2 sm mono">{failLine.text.trim()}</span>
        </div>
      ) : null}
      <div className="runl">
        <div className="col" style={{ gap: 14 }}>
          {/* Un'esecuzione può non avere job (per esempio con un workflow non valido): niente elenchi vuoti. */}
          {currentJob ? (
            <>
              <div className="card gi">
                <div className="eyebrow" style={{ padding: '14px 16px 6px' }}>{t('run.jobs')}</div>
                <div className="list">
                  {jobs.map((j) => {
                    const look = CI_LOOK[j.outcome]
                    return (
                      <button
                        key={j.id}
                        type="button"
                        className={cn('item tight', currentJob?.id === j.id && 'sel')}
                        onClick={() => {
                          setJobId(j.id)
                          setStepNo(null)
                          setSearch('')
                        }}
                      >
                        <Icon name={look.icon} className={cn(look.text, j.outcome === 'run' && 'spin')} />
                        <span className={cn('grow', currentJob?.id === j.id && 'b')}>{j.name}</span>
                        <span className="mono muted sm">{j.outcome === 'skip' ? t('run.skipped') : duration(j.duration_seconds)}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="card gi">
                <div className="eyebrow" style={{ padding: '14px 16px 6px' }}>{t('run.stepsOf', { name: currentJob.name })}</div>
                <div className="list">
                  {steps.map((s) => {
                    const look = CI_LOOK[s.outcome]
                    return (
                      <button key={s.number} type="button" className={cn('item tight', step?.number === s.number && 'sel')} onClick={() => { setStepNo(s.number); setSearch('') }}>
                        <Icon name={look.icon} size="s" className={cn(look.text, s.outcome === 'run' && 'spin')} />
                        <span className={cn('grow sm', step?.number === s.number && 'b')}>{s.name}</span>
                        <Icon name="right" size="s" className="muted" />
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          ) : null}
          <div className="card pad col" style={{ gap: 8 }}>
            <span className="eyebrow">{t('run.artifacts')}</span>
            {r.artifacts.length === 0 ? <span className="muted sm">{t('run.noArtifacts')}</span> : null}
            {r.artifacts.map((a) => (
              <a key={a.id} href={r.html_url} target="_blank" rel="noreferrer" className="row" style={{ color: 'inherit', textDecoration: 'none' }}>
                <Icon name="clip" size="s" className="muted" />
                <span className={cn('mono sm grow', a.expired && 'muted')} style={{ textAlign: 'left', textDecoration: a.expired ? 'line-through' : undefined }}>{a.name}</span>
                <span className="muted xs">{fileSize(a.size_bytes)}</span>
                <Icon name="download" size="s" className="acc" />
              </a>
            ))}
          </div>
        </div>
        <div className="col" style={{ gap: 10, minWidth: 0 }}>
          <div className="row wrap" style={{ gap: 8 }}>
            <span className="b grow">{step?.name ?? currentJob?.name}</span>
            <label className="searchbox" style={{ cursor: 'text', width: phone ? '100%' : 240 }}>
              <Icon name="search" size="s" />
              <input className="grow" style={{ border: 0, background: 'transparent', font: 'inherit', color: 'var(--text)', outline: 'none', minWidth: 0 }} placeholder={t('run.search')} aria-label={t('run.search')} value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <Button size="sm" onClick={copy} disabled={!step}>
              <Icon name="copy" size="s" />
              {t('run.copy')}
            </Button>
          </div>
          <div className="log" style={{ maxHeight: phone ? 420 : 560 }} aria-live={r.outcome === 'run' ? 'polite' : undefined}>
            {!currentJob ? (
              <div className="ln"><span className="d">{t('run.noJobs')}</span></div>
            ) : log.isPending ? (
              <div className="ln"><span className="d">{t('run.loadingLog')}</span></div>
            ) : log.isError ? (
              <div className="ln"><span className="e">{t('common.genericError')}</span></div>
            ) : shown.length ? (
              shown.map((l) => {
                const k = lineKind(l.text)
                return (
                  <div key={l.n} className={cn('ln', k === 'e' && 'hl')}>
                    <span className="n">{l.n}</span>
                    <span className={k}>{mark(l.text)}</span>
                  </div>
                )
              })
            ) : (
              <div className="ln"><span className="d">{term ? t('run.noMatch', { term: search }) : t('run.noLog')}</span></div>
            )}
            {r.outcome === 'run' && step?.outcome === 'run' ? (
              <div className="ln">
                <span className="n" />
                <span className="w">
                  <Icon name="loader" size="s" className="spin" /> {t('run.running')}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Screen>
  )
}
