import type { PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AreaTile } from '@/components/tasks/AreaTile'
import { Badge, PrioBadge } from '@/components/ui/Bits'
import { Icon } from '@/components/ui/Icon'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { linkLabel } from '@/lib/tasks'
import { projectColor } from '@/lib/projectColor'
import { cn } from '@/lib/utils'
import { isCompleted, type Task } from '@/types/api'

/**
 * Scheda di un task: proprietario (progetto o area) e priorità in alto, titolo, poi tipo,
 * checklist, allegati, gruppo e collegamento. Forma identica in ogni colonna.
 */
export function TaskCard({
  task,
  onOpen,
  onPointerDown,
  floating = false,
}: {
  task: Task
  onOpen?: () => void
  onPointerDown?: (e: ReactPointerEvent<HTMLElement>) => void
  /** Scheda che segue il puntatore durante il trascinamento. */
  floating?: boolean
  /** Mantenuto per compatibilità con le chiamate esistenti. */
  initial?: string
}) {
  const { t } = useTranslation()
  const done = isCompleted(task.status)
  const link = linkLabel(task)
  const checklistDone = task.checklist_total > 0 && task.checklist_done === task.checklist_total
  const files = task.attachments?.length ?? 0
  return (
    <button
      type="button"
      className={cn('kcard', floating && 'kfloat')}
      draggable={false}
      // Il logo del progetto è un'immagine, trascinabile di suo: il drag nativo del browser
      // annullerebbe quello della board (pointercancel) e la scheda tornerebbe al suo posto.
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={onPointerDown}
      onClick={onOpen}
      tabIndex={floating ? -1 : undefined}
    >
      <div className="row" style={{ gap: 6 }}>
        {task.area ? (
          <AreaTile color={task.area.color} size={26} radius={8} />
        ) : (
          <ProjectTile name={task.project?.name ?? '?'} color={projectColor(task.project)} logo={task.project?.logo_url} size={26} radius={8} />
        )}
        <span className="muted sm grow ellipsis">{task.project?.name ?? (task.area ? t('board.withinArea', { name: task.area.name }) : '')}</span>
        <PrioBadge p={task.priority} />
      </div>
      <span className={cn('b', done && 'muted')} style={{ lineHeight: 1.35, textDecoration: done ? 'line-through' : undefined }}>
        {task.title}
      </span>
      <div className="row wrap" style={{ gap: 8 }}>
        <Badge>{t(`typeLabel.${task.type}`)}</Badge>
        {task.checklist_total > 0 ? (
          <span className={cn('sm row', checklistDone ? 'c-ok' : 'muted')} style={{ gap: 4 }}>
            <Icon name="checkc" size="s" />
            {task.checklist_done}/{task.checklist_total}
          </span>
        ) : null}
        {files > 0 ? (
          <span className="muted sm row" style={{ gap: 3 }}>
            <Icon name="clip" size="s" />
            {files}
          </span>
        ) : null}
        {task.group ? (
          <span className="muted sm row" style={{ gap: 3 }}>
            <Icon name="layers" size="s" />
            {t('board.groupShort')}
          </span>
        ) : null}
        {done ? <span className="muted sm">{t('board.completed')}</span> : null}
        <span className="grow" />
        {link ? <span className="muted sm mono">{link}</span> : null}
      </div>
    </button>
  )
}
