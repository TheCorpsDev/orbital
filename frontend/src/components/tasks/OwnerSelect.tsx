import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useTranslation } from 'react-i18next'
import { useBoards } from '@/api/boards'
import { useOverview } from '@/api/projects'
import { AreaTile } from '@/components/tasks/AreaTile'
import { Icon } from '@/components/ui/Icon'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { projectColor } from '@/lib/projectColor'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { cn } from '@/lib/utils'
import type { OwnerKey } from '@/lib/owner'

interface OwnerSelectProps {
  value: OwnerKey
  onChange: (value: OwnerKey) => void
  label: string
  /** Voce "tutti" in cima (filtro della board). */
  allLabel?: string
  placeholder?: string
  className?: string
}

/** Menu "Progetto o area": progetti con la loro tessera, poi le aree (canvas: Proposta · Nuovo task in un'area). */
export function OwnerSelect({ value, onChange, label, allLabel, placeholder, className }: OwnerSelectProps) {
  const { t } = useTranslation()
  const overview = useOverview()
  const boards = useBoards()
  const projects = overview.data?.projects ?? []
  const areas = boards.data?.areas ?? []
  const project = projects.find((p) => `r:${p.id}` === value)
  const area = areas.find((a) => `a:${a.area_id}` === value)
  const container = useOverlayContainer()

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger aria-label={label} className={cn('field row', className)} style={{ cursor: 'pointer', textAlign: 'left' }}>
        {project && <ProjectTile name={project.name} color={projectColor(project)} logo={project.logo_url} size={22} radius={7} />}
        {area && <AreaTile color={area.color} size={22} radius={7} />}
        <span className="grow ellipsis b">{project?.name ?? area?.name ?? (value === '' && allLabel ? allLabel : (placeholder ?? '—'))}</span>
        <Icon name="down" size="s" className="muted" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal container={container}>
        <DropdownMenu.Content align="start" sideOffset={6} collisionPadding={8} className="menu rx glass-x pop" style={{ maxHeight: 'min(420px,70vh)' }}>
          {allLabel && (
            <DropdownMenu.Item onSelect={() => onChange('')} className={cn('mi', value === '' && 'on')}>
              {allLabel}
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Label className="mh">{t('owner.projects')}</DropdownMenu.Label>
          {projects.map((p) => (
            <DropdownMenu.Item key={p.id} onSelect={() => onChange(`r:${p.id}`)} className={cn('mi', value === `r:${p.id}` && 'on')}>
              <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={22} radius={7} />
              <span className="grow">{p.name}</span>
            </DropdownMenu.Item>
          ))}
          {areas.length > 0 && (
            <>
              <DropdownMenu.Separator className="sep" />
              <DropdownMenu.Label className="mh">{t('owner.areas')}</DropdownMenu.Label>
              {areas.map((a) => (
                <DropdownMenu.Item key={a.area_id} onSelect={() => onChange(`a:${a.area_id}`)} className={cn('mi', value === `a:${a.area_id}` && 'on')}>
                  <AreaTile color={a.color} size={22} radius={7} />
                  <span className="grow">{a.name}</span>
                </DropdownMenu.Item>
              ))}
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
