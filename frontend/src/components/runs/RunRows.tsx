import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useCancelRun, useRerun } from '@/api/runs'
import { CiBadge } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/States'
import { duration, when } from '@/lib/format'
import { useEventLabel } from '@/lib/events'
import type { WorkflowRun } from '@/types/api'

/** Elenco di esecuzioni in righe (telefono e schede di un progetto): stato, titolo, ramo, log e riesegui. */
export function RunRows({ runs, compact }: { runs: WorkflowRun[]; compact?: boolean }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const rerun = useRerun()
  const cancel = useCancelRun()
  const eventLabel = useEventLabel()
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  if (!runs.length) {
    return (
      <div className="card">
        <EmptyState icon="play" title={t('actions.noRuns')} />
      </div>
    )
  }
  return (
    <div className="card list gi">
      {runs.map((r) => (
        <div key={r.id} className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
          <CiBadge ci={r.outcome} short />
          <button
            type="button"
            className="col grow"
            style={{ appearance: 'none', border: 0, background: 'none', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer', padding: 0, minWidth: 150 }}
            onClick={() => navigate(`/actions/${r.id}`)}
          >
            <span className="b">
              {compact ? '' : `${r.repository?.project?.name ?? r.repository?.name} · `}
              {r.workflow} <span className="muted mono">#{r.run_number}</span>
            </span>
            <span className="muted sm">
              <span className="mono">{r.branch}</span> · {eventLabel(r.event)} · {duration(r.duration_seconds)} · {when(r.started_at)}
            </span>
          </button>
          <div className="row" style={{ gap: 6 }}>
            <Button size="sm" onClick={() => navigate(`/actions/${r.id}`)}>
              {t('actions.log')}
            </Button>
            {r.outcome === 'run' ? (
              <Button size="sm" onClick={() => cancel.mutate(r.id, { onSuccess: () => toast.success(t('actions.cancelDone')), onError })}>
                {t('actions.cancel')}
              </Button>
            ) : (
              <Button size="sm" onClick={() => rerun.mutate({ ids: [r.id], failed_only: r.outcome === 'fail' }, { onSuccess: () => toast.success(t('actions.rerunDone')), onError })}>
                {t('actions.rerun')}
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
