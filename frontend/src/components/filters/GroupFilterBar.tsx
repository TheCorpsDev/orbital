import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useGroups } from '@/api/groups'
import { Chip } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { useFilters } from '@/stores/filters'

/**
 * Pillole dei tag con pallino colorato ("Tutti", "Clienti"…) e «Nuovo tag».
 * Su desktop se ne sceglie uno alla volta, sul telefono anche più d'uno.
 */
export function GroupFilterBar({ counts, showNew = true, multi = false }: { counts?: Record<number | 'all', number>; showNew?: boolean; multi?: boolean }) {
  const { t } = useTranslation()
  const groups = useGroups()
  const groupIds = useFilters((s) => s.groupIds)
  const setGroup = useFilters((s) => s.setGroup)
  const toggleGroup = useFilters((s) => s.toggleGroup)
  const all = groupIds.length === 0

  return (
    <>
      <Chip pressed={all} onClick={() => setGroup(null)}>
        {t('filters.all')}
        {counts ? <span className="n">{counts.all}</span> : null}
      </Chip>
      {groups.data?.map((group) => {
        const on = groupIds.includes(group.id)
        return (
          <Chip key={group.id} pressed={on} onClick={() => (multi ? toggleGroup(group.id) : setGroup(group.id))}>
            <span className="dot" style={{ background: `var(--g-${group.color})` }} />
            {group.name}
            {counts ? <span className="n">{counts[group.id] ?? 0}</span> : null}
          </Chip>
        )
      })}
      {showNew ? (
        <Link to="/impostazioni/insiemi" className="chip">
          <Icon name="plus" size="s" />
          {t('filters.newGroup')}
        </Link>
      ) : null}
    </>
  )
}
