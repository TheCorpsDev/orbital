import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { boardName, useBoards } from '@/api/boards'
import { useGroups } from '@/api/groups'
import { useOverview } from '@/api/projects'
import { Button } from '@/components/ui/Button'
import { Screen } from '@/components/layout/Screen'
import { Badge, IconButton } from '@/components/ui/Bits'
import { useLayout } from '@/hooks/useLayout'
import { Segmented } from '@/components/ui/Chip'
import { Icon } from '@/components/ui/Icon'
import { projectColor } from '@/lib/projectColor'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { useFillHeight } from '@/hooks/useFillHeight'
import { useTaskDialog } from '@/stores/taskDialog'
import { AreaTile } from '@/components/tasks/AreaTile'
import { BoardFilterBar } from '@/components/board/BoardFilterBar'
import { useBoardFilters } from '@/stores/boardFilters'
import { useVoiceDialog } from '@/stores/voiceDialog'
import { useBoardTasks } from '@/api/tasks'
import { useStoredDraft, useVoiceInApp } from '@/api/ai'
import { toast } from 'sonner'
import { KanbanBoard } from './KanbanBoard'
import { PhoneBoard } from './PhoneBoard'

/** Altezza delle colonne di ogni progetto nella vista "Per progetto". */
const LANE_HEIGHT = 440

/** Board Kanban (canvas: Desktop › Board; Mobile › Board). Lista e Calendario tolti su richiesta. */
export function BoardPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const phone = useLayout() === 'phone'
  const groups = useGroups()
  const overview = useOverview()
  const boards = useBoards()
  const openTask = useTaskDialog((s) => s.openTask)
  const openNew = useTaskDialog((s) => s.openNew)
  const openVoice = useVoiceDialog((s) => s.openVoice)
  const voiceInApp = useVoiceInApp()
  // I filtri restano salvati: cambiando schermata o ricaricando la pagina li ritrovi come li avevi lasciati.
  const stored = useBoardFilters()
  const { lanes, q: search, projects: fProjects, areas: fAreas, tags: fTags } = stored
  const setLanes = (value: boolean) => stored.set({ lanes: value })
  // ?progetto=ID o ?area=ID (da Panoramica e dettaglio progetto) hanno la precedenza e diventano il filtro salvato.
  const urlProject = Number(params.get('progetto')) || null
  const urlArea = Number(params.get('area')) || null
  const projectIds = urlProject ? [urlProject] : urlArea ? [] : fProjects
  const areaIds = urlArea ? [urlArea] : urlProject ? [] : fAreas
  // Un solo progetto (o una sola area) scelto: la board usa le sue colonne e i nuovi task nascono lì.
  const projectId = areaIds.length === 0 && projectIds.length === 1 ? projectIds[0] : null
  const areaId = projectIds.length === 0 && areaIds.length === 1 ? areaIds[0] : null
  const ownerPrefill = projectId ? { project_id: projectId } : areaId ? { area_id: areaId } : {}
  // Sotto i 640 px c'è la barra in basso: più spazio libero in fondo.
  const [bottomGap] = useState(() => (window.innerWidth < 640 ? 112 : 32))
  const { ref: fillRef, height: fillHeight } = useFillHeight<HTMLDivElement>(bottomGap, 380)
  const settingsLink = projectId ? `/board/impostazioni?progetto=${projectId}` : areaId ? `/board/impostazioni?area=${areaId}` : '/board/impostazioni'
  const query = {
    projectIds: projectIds.length ? projectIds : undefined,
    areaIds: areaIds.length ? areaIds : undefined,
    tagIds: fTags,
    priorities: stored.priorities,
    types: stored.types,
    statuses: stored.statuses,
    search,
  }

  const counted = useBoardTasks({ ...query, projectId: projectId ?? undefined, areaId: areaId ?? undefined }, {})
  const totalTasks = (counted.data ?? []).reduce((n, c) => n + c.total, 0)

  useEffect(() => {
    if (!urlProject && !urlArea) return
    stored.set({ projects: urlProject ? [urlProject] : [], areas: urlArea ? [urlArea] : [] })
    const next = new URLSearchParams(params)
    next.delete('progetto')
    next.delete('area')
    setParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlProject, urlArea])

  // Filtri salvati su progetti, aree o tag che non esistono più (o non sono più visibili) vengono tolti.
  useEffect(() => {
    if (!overview.data || !boards.data || !groups.data) return
    const projects = fProjects.filter((id) => overview.data.projects.some((p) => p.id === id))
    const areas = fAreas.filter((id) => boards.data.areas.some((a) => a.area_id === id))
    const tags = fTags.filter((id) => groups.data.some((g) => g.id === id))
    if (projects.length !== fProjects.length || areas.length !== fAreas.length || tags.length !== fTags.length) stored.set({ projects, areas, tags })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview.data, boards.data, groups.data])

  // ?task=ID apre il dettaglio, ?nuovo=1 apre la creazione (da Panoramica, notifiche, ricerca).
  useEffect(() => {
    const taskId = params.get('task')
    if (taskId) openTask(Number(taskId))
    else if (params.get('nuovo')) openNew(ownerPrefill)
    if (taskId || params.get('nuovo')) {
      const next = new URLSearchParams(params)
      next.delete('task')
      next.delete('nuovo')
      setParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, setParams, openTask, openNew, projectId, areaId])

  // ?bozza=ID arriva dal bot Telegram ("Modifica nell'app"): apre il modulo già compilato.
  const draftId = params.get('bozza')
  const storedDraft = useStoredDraft(draftId)
  useEffect(() => {
    if (!draftId || storedDraft.isPending) return
    const next = new URLSearchParams(params)
    next.delete('bozza')
    setParams(next, { replace: true })
    if (!storedDraft.data) return void toast.error(t('voice.draftExpired'))
    const d = storedDraft.data.draft
    openNew(
      {
        project_id: d.project_id ?? undefined,
        area_id: d.area_id ?? undefined,
        project_ids: d.project_ids?.length ? d.project_ids : undefined,
        board_column_id: d.board_column_id,
        priority: d.priority,
        title: d.title,
        description: d.description,
        checklist: d.checklist,
      },
      storedDraft.data.id,
    )
  }, [draftId, storedDraft.isPending, storedDraft.data, params, setParams, openNew, t])

  // Corsie: un progetto per riga, solo quelli che passano i filtri su progetto e tag; le aree non hanno tag.
  const laneProjects = (areaIds.length > 0 && projectIds.length === 0 ? [] : (overview.data?.projects ?? [])).filter(
    (p) => (projectIds.length === 0 || projectIds.includes(p.id)) && (fTags.length === 0 || p.groups.some((g) => fTags.includes(g.id))),
  )
  const laneAreas = fTags.length > 0 || (projectIds.length > 0 && areaIds.length === 0) ? [] : (boards.data?.areas ?? []).filter((a) => areaIds.length === 0 || areaIds.includes(a.area_id))
  const laneQuery = { tagIds: fTags, priorities: stored.priorities, types: stored.types, statuses: stored.statuses, search }

  const title = boardName(boards.data, projectId, areaId) || t('board.title')
  const sub = `${t('board.subtitle', { count: totalTasks, tags: fTags.length ? groups.data?.filter((g) => fTags.includes(g.id)).map((g) => g.name).join(', ') : t('board.allGroups') })}`

  if (phone) {
    return (
      <Screen
        tabRoot
        title={title}
        right={
          <>
            <IconButton icon="settings" label={t('board.settings')} lg quiet={false} onClick={() => navigate(settingsLink)} />
            {voiceInApp ? <IconButton icon="mic" label={t('search.cmdVoice')} lg quiet={false} onClick={() => openVoice(projectId || null)} /> : null}
          </>
        }
      >
        <PhoneBoard filters={query} projectId={projectId ?? undefined} areaId={areaId ?? undefined} ownerPrefill={ownerPrefill} />
      </Screen>
    )
  }

  return (
    <Screen
      title={title}
      sub={sub}
      actions={
        <>
          <Segmented
            full={false}
            value={lanes ? 'lanes' : 'flat'}
            onChange={(v) => setLanes(v === 'lanes')}
            options={[{ value: 'flat', label: t('board.flat') }, { value: 'lanes', label: t('board.lanes') }]}
          />
          <IconButton icon="settings" label={t('boardSettings.open')} quiet={false} onClick={() => navigate(settingsLink)} />
          {voiceInApp ? (
            <Button onClick={() => openVoice(projectId || null)}>
              <Icon name="mic" size="s" />
              {t('board.dictate')}
            </Button>
          ) : null}
          <Button variant="primary" onClick={() => openNew(ownerPrefill)}>
            <Icon name="plus" size="s" />
            {t('board.newTask')}
          </Button>
        </>
      }
    >
      <BoardFilterBar />

      {lanes ? (
        <div className="col" style={{ gap: 16 }}>
          {laneProjects.map((project) => (
            <div key={project.id} className="card" style={{ padding: 14 }}>
              <div className="row" style={{ padding: '2px 6px 10px', gap: 10 }}>
                <ProjectTile name={project.name} color={projectColor(project)} logo={project.logo_url} size={26} radius={8} />
                <span className="md">{boardName(boards.data, project.id) || project.name}</span>
                <span className="muted sm grow">{project.name}</span>
              </div>
              <KanbanBoard projectId={project.id} filters={laneQuery} height={LANE_HEIGHT} />
            </div>
          ))}
          {laneAreas.map((area) => (
            <div key={`a${area.area_id}`} className="card" style={{ padding: 14 }}>
              <div className="row" style={{ padding: '2px 6px 10px', gap: 10 }}>
                <AreaTile color={area.color} size={26} radius={8} />
                <span className="md">{area.name}</span>
                <Badge>{t('owner.areaBadge')}</Badge>
              </div>
              <KanbanBoard areaId={area.area_id} filters={laneQuery} height={LANE_HEIGHT} />
            </div>
          ))}
        </div>
      ) : (
        <div ref={fillRef}>
          <KanbanBoard projectId={projectId ?? undefined} areaId={areaId ?? undefined} filters={query} height={fillHeight} />
        </div>
      )}
    </Screen>
  )
}
