import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useBulkMerge, usePullRequests } from '@/api/pullRequests'
import { Badge, Check } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { Switch } from '@/components/ui/Switch'
import { useMergeDialog } from '@/stores/mergeDialog'
import { cn } from '@/lib/utils'

/**
 * Conferma del merge in blocco: elenca le PR pronte con una casella per ciascuna, opzione per
 * eliminare i branch, notifica a comparsa con l'esito.
 */
export function MergeReadyDialog({
  open,
  onOpenChange,
  projectId,
  ids,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Solo le PR pronte di un progetto. */
  projectId?: number
  /** In alternativa, PR già scelte (selezione del centro Dependabot). */
  ids?: number[]
}) {
  const { t } = useTranslation()
  const [deleteBranches, setDeleteBranches] = useState(true)
  const [skip, setSkip] = useState<number[]>([])
  const prs = usePullRequests({ projectId, dependabot: true }, open)
  const merge = useBulkMerge()

  const base = (prs.data ?? []).filter((pr) => (ids ? ids.includes(pr.id) : pr.ready_to_merge))
  const chosen = base.filter((pr) => !skip.includes(pr.id))

  const confirm = () =>
    merge.mutate(
      { ids: chosen.map((pr) => pr.id), delete_branch: deleteBranches },
      {
        onSuccess: (result) => {
          if (result.merged > 0) toast.success(t('overview.merged', { count: result.merged }))
          if (result.failed > 0) {
            const reason = result.results.find((r) => !r.merged)?.message
            toast.error(t('overview.mergeFailed', { count: result.failed }), { description: reason ?? undefined })
          }
          onOpenChange(false)
        },
        onError: (error) => toast.error(errorMessage(error, t('common.genericError'))),
      },
    )

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t('overview.mergeConfirmTitle', { count: chosen.length })}
      icon="merge"
      footer={
        <>
          <Button size="lg" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button size="lg" variant="primary" disabled={chosen.length === 0 || merge.isPending} onClick={confirm}>
            {merge.isPending ? t('overview.merging') : t('overview.mergeButton', { count: chosen.length })}
          </Button>
        </>
      }
    >
      <p className="t2" style={{ lineHeight: 1.55, margin: 0 }}>{t('overview.mergeConfirmBody')}</p>
      <div className="card list gi">
        {base.map((pr) => {
          const on = !skip.includes(pr.id)
          const name = pr.dependency ?? pr.title
          return (
            <div key={pr.id} className={cn('item tight', merge.isPending && on && 'merged')} style={{ minHeight: 48 }}>
              <Check on={on} label={t('overview.include', { name })} onChange={() => setSkip(on ? skip.concat(pr.id) : skip.filter((x) => x !== pr.id))} />
              <ProjectTile name={pr.repository?.project?.name ?? pr.repository?.name ?? '?'} color={pr.repository?.color ?? undefined} logo={pr.repository?.logo_url} size={26} radius={8} />
              <div className="col grow" style={{ minWidth: 0 }}>
                <span className="mono sm b ellipsis">{name}</span>
                <span className="muted xs">{pr.repository?.project?.name ?? pr.repository?.name} · #{pr.number}</span>
              </div>
              <span className="mono sm muted">{pr.from} → {pr.to}</span>
              {pr.update_type ? <Badge tone={pr.update_type === 'major' ? 'b-major' : pr.update_type === 'minor' ? 'b-info' : ''}>{pr.update_type}</Badge> : null}
            </div>
          )
        })}
      </div>
      <div className="row between">
        <span className="t2">{t('overview.deleteBranches')}</span>
        <Switch checked={deleteBranches} onCheckedChange={setDeleteBranches} label={t('overview.deleteBranches')} />
      </div>
    </Modal>
  )
}

/** Montata una volta nella shell: apre la finestra quando la richiede lo store. */
export function MergeDialogHost() {
  const { open, projectId, ids, close } = useMergeDialog()
  return <MergeReadyDialog open={open} onOpenChange={(o) => !o && close()} projectId={projectId} ids={ids} />
}
