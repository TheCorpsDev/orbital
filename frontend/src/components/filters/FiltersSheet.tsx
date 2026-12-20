import { useTranslation } from 'react-i18next'
import { useGroups } from '@/api/groups'
import { Button } from '@/components/ui/Button'
import { Chip, Segmented } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { Switch } from '@/components/ui/Switch'
import { useFilters, type CiFilter, type ProjectSort } from '@/stores/filters'

/** Finestra Filtri: tag, stato della CI, solo con aggiornamenti e ordinamento. */
export function FiltersSheet({ open, onOpenChange, count }: { open: boolean; onOpenChange: (open: boolean) => void; count: number }) {
  const { t } = useTranslation()
  const groups = useGroups()
  const f = useFilters()
  const sorts: [ProjectSort, string][] = [
    ['manual', t('filters.sortManual')],
    ['urgent', t('filters.sortUrgent')],
    ['activity', t('filters.sortActivity')],
    ['name', t('filters.sortName')],
    ['prs', t('filters.sortPrs')],
  ]

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={t('filters.title')}
      icon="filter"
      footer={
        <>
          <Button size="lg" onClick={f.reset}>
            {t('filters.reset')}
          </Button>
          <Button size="lg" variant="primary" onClick={() => onOpenChange(false)}>
            {t('filters.show', { count })}
          </Button>
        </>
      }
    >
      <div className="col" style={{ gap: 8 }}>
        <span className="label" style={{ margin: 0 }}>{t('filters.groups')}</span>
        <div className="row wrap" style={{ gap: 6 }}>
          {groups.data?.map((g) => (
            <Chip key={g.id} pressed={f.groupIds.includes(g.id)} onClick={() => f.toggleGroup(g.id)}>
              <span className="dot" style={{ background: `var(--g-${g.color})` }} />
              {g.name}
            </Chip>
          ))}
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span className="label" style={{ margin: 0 }}>{t('filters.ciState')}</span>
        <Segmented<CiFilter>
          value={f.ci}
          onChange={(ci) => f.set({ ci })}
          options={[
            { value: 'all', label: t('filters.ciAll') },
            { value: 'fail', label: t('filters.ciFail') },
            { value: 'run', label: t('filters.ciRun') },
            { value: 'ok', label: t('filters.ciOk') },
          ]}
        />
      </div>
      <div className="row between">
        <div className="col">
          <span className="b">{t('filters.withUpdates')}</span>
          <span className="muted sm">{t('filters.withUpdatesHint')}</span>
        </div>
        <Switch checked={f.withUpdates} onCheckedChange={(v) => f.set({ withUpdates: v })} label={t('filters.withUpdates')} />
      </div>
      <div className="col" style={{ gap: 8 }}>
        <span className="label" style={{ margin: 0 }}>{t('filters.sortBy')}</span>
        <div className="card list gi">
          {sorts.map(([value, label]) => (
            <button key={value} type="button" className="item tight" aria-pressed={f.sort === value} onClick={() => f.set({ sort: value })}>
              <span className="grow">{label}</span>
              {f.sort === value ? <Icon name="check" className="acc" /> : null}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  )
}
