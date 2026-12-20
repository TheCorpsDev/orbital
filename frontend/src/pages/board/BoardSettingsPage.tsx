import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { columnsFor, useBoardActions, useBoards } from '@/api/boards'
import { useOverview } from '@/api/projects'
import { Screen } from '@/components/layout/Screen'
import { ColumnsEditor } from '@/components/board/ColumnsEditor'
import { AreaTile } from '@/components/tasks/AreaTile'
import { Button } from '@/components/ui/Button'
import { ColorPicker } from '@/components/ui/ColorPicker'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormDialog } from '@/components/ui/FormDialog'
import { Icon } from '@/components/ui/Icon'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { Skeleton } from '@/components/ui/States'
import { projectColor } from '@/lib/projectColor'
import { cn } from '@/lib/utils'
import { GROUP_COLORS, type GroupColor } from '@/types/api'

type Badge = 'own' | 'inherit' | 'model' | 'generic'

const BADGE_STYLE: Record<Badge, string> = {
  own: 'bg-accent-soft text-accent-text',
  inherit: 'bg-inset text-text2',
  model: 'bg-inset text-text2',
  generic: 'bg-inset text-text2',
}

/** Voce dell'elenco a sinistra: segno, nome, riga di stato e badge. */
function NavItem({ active, onClick, tile, name, sub, badge, badgeLabel }: { active: boolean; onClick: () => void; tile: ReactNode; name: string; sub: string; badge: Badge; badgeLabel: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 p-2.5 text-left text-text',
        active ? 'bg-accent-soft shadow-[inset_0_0_0_1.5px_var(--accent)]' : 'bg-transparent hover:bg-inset',
      )}
    >
      {tile}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-extrabold">{name}</span>
        <span className="block truncate text-xs text-muted">{sub}</span>
      </span>
      <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap', BADGE_STYLE[badge])}>{badgeLabel}</span>
    </button>
  )
}

/** Titolo di una sezione dell'elenco. */
function NavLabel({ children }: { children: ReactNode }) {
  return <span className="px-2.5 pt-3 pb-1.5 text-[11px] font-extrabold tracking-[0.08em] text-muted uppercase">{children}</span>
}

/** Campo del nome della board, salvato all'uscita dal campo. */
function NameField({ initial, placeholder, hint, label, onSave }: { initial: string; placeholder?: string; hint: string; label: string; onSave: (value: string) => void }) {
  const [name, setName] = useState(initial)
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-text2">
        {label}
        <input
          value={name}
          maxLength={60}
          placeholder={placeholder}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => onSave(name.trim())}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          className="h-11 max-w-[420px] rounded-[10px] border border-strong bg-surface px-3 text-[15px] font-bold text-text"
        />
      </label>
      <span className="text-xs text-muted">{hint}</span>
    </div>
  )
}

/** Impostazioni della board: elenco di colonne di base, progetti e aree a sinistra, editor di quello che scegli a destra. */
export function BoardSettingsPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const boards = useBoards()
  const overview = useOverview()
  const actions = useBoardActions()
  const projectId = params.get('progetto') ? Number(params.get('progetto')) : null
  const areaId = !projectId && params.get('area') ? Number(params.get('area')) : null
  const [creatingArea, setCreatingArea] = useState(false)
  const [areaName, setAreaName] = useState('')
  const [areaColor, setAreaColor] = useState<GroupColor>('teal')
  const [confirmDeleteArea, setConfirmDeleteArea] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))

  const setScope = (id: number | null, kind: 'progetto' | 'area' = 'progetto') => {
    setParams(id ? { [kind]: String(id) } : {}, { replace: true })
  }

  if (!boards.data) {
    return (
      <Screen title={t('boardSettings.title')} backTo="/board" backLabel={t('nav.board')}>
        <Skeleton className="h-[120px] rounded-2xl" />
        <Skeleton className="h-[420px] rounded-2xl" />
      </Screen>
    )
  }

  const general = boards.data.general
  const project = boards.data.projects.find((p) => p.project_id === projectId)
  const area = boards.data.areas.find((a) => a.area_id === areaId)
  const visual = (id: number) => overview.data?.projects.find((p) => p.id === id)
  const columns = columnsFor(boards.data, projectId, areaId)
  const locked = (project !== undefined && !project.own_columns) || (area !== undefined && !area.own_columns)
  const currentName = area ? area.name : project ? (project.name ?? '') : general.name
  const scopeKey = `${projectId ?? 0}-${areaId ?? 0}-${locked}`

  const createArea = () => {
    if (!areaName.trim()) return
    actions.createArea.mutate(
      { name: areaName.trim(), color: areaColor },
      {
        onSuccess: (data) => {
          setAreaName('')
          setCreatingArea(false)
          setScope(data.areas.reduce((max, a) => (a.area_id > max ? a.area_id : max), 0) || null, 'area')
        },
        onError,
      },
    )
  }

  // Titolo, tipo e riquadro informativo della scelta corrente.
  const pane = area
    ? area.is_default
      ? { kind: t('boardSettings.kindGeneric'), tone: 'bg-[var(--g-teal-bg)] text-[var(--g-teal-fg)]', title: t('boardSettings.genericTitle'), hint: t('boardSettings.genericHint') }
      : area.own_columns
        ? { kind: t('boardSettings.kindAreaOwn'), tone: 'bg-warn-bg text-warn-fg', title: t('boardSettings.ownTitle', { project: area.name }), hint: t('boardSettings.ownHintArea') }
        : { kind: t('boardSettings.kindAreaInherit'), tone: 'bg-inset text-text2', title: t('boardSettings.inheritTitle', { project: area.name }), hint: t('boardSettings.areaHint') }
    : project
      ? project.own_columns
        ? { kind: t('boardSettings.kindProjectOwn'), tone: 'bg-warn-bg text-warn-fg', title: t('boardSettings.ownTitle', { project: project.project }), hint: t('boardSettings.ownHint') }
        : { kind: t('boardSettings.kindProjectInherit'), tone: 'bg-inset text-text2', title: t('boardSettings.inheritTitle', { project: project.project }), hint: t('boardSettings.inheritHint') }
      : { kind: t('boardSettings.kindBase'), tone: 'bg-accent-soft text-accent-text', title: t('boardSettings.generalTitle'), hint: t('boardSettings.generalHint', { count: general.inheriting_projects, total: general.projects_count }) }

  const paneTile = area ? (
    <AreaTile color={area.color} size={48} radius={12} />
  ) : project ? (
    <ProjectTile name={project.project} color={projectColor(visual(project.project_id))} logo={visual(project.project_id)?.logo_url} size={48} radius={12} />
  ) : (
    <span className="flex size-12 items-center justify-center rounded-xl bg-accent-soft text-accent-text"><Icon name="board" size={22} /></span>
  )

  return (
    <Screen title={t('boardSettings.title')} sub={t('boardSettings.autosaveChoose')} backTo={projectId ? `/board?progetto=${projectId}` : areaId ? `/board?area=${areaId}` : '/board'} backLabel={t('nav.board')}>
      <div className="flex flex-wrap items-stretch gap-6">
        <nav aria-label={t('boardSettings.which')} className="flex w-full flex-col gap-0.5 rounded-2xl border border-line bg-surface p-3 sm:w-[330px] sm:shrink-0">
          <NavLabel>{t('boardSettings.navBase')}</NavLabel>
          <NavItem
            active={!project && !area}
            onClick={() => setScope(null)}
            tile={<span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-accent-soft text-accent-text"><Icon name="board" size={16} /></span>}
            name={t('boardSettings.navBase')}
            sub={t('boardSettings.subBase', { count: general.inheriting_projects, total: general.projects_count })}
            badge="model"
            badgeLabel={t('boardSettings.badgeModel')}
          />
          <NavLabel>{t('boardSettings.navProjects')}</NavLabel>
          {boards.data.projects.map((p) => (
            <NavItem
              key={p.project_id}
              active={p.project_id === projectId}
              onClick={() => setScope(p.project_id)}
              tile={<ProjectTile name={p.project} color={projectColor(visual(p.project_id))} logo={visual(p.project_id)?.logo_url} size={32} radius={9} />}
              name={p.project}
              sub={p.own_columns ? t('boardSettings.subOwn') : t('boardSettings.subInherit')}
              badge={p.own_columns ? 'own' : 'inherit'}
              badgeLabel={p.own_columns ? t('boardSettings.badgeOwn') : t('boardSettings.badgeInherit')}
            />
          ))}
          <NavLabel>{t('boardSettings.navAreas')}</NavLabel>
          {boards.data.areas.map((a) => (
            <NavItem
              key={a.area_id}
              active={a.area_id === areaId}
              onClick={() => setScope(a.area_id, 'area')}
              tile={<AreaTile color={a.color} size={32} radius={9} />}
              name={a.name}
              sub={a.is_default ? t('boardSettings.subGeneric') : a.own_columns ? t('boardSettings.subOwn') : t('boardSettings.subInherit')}
              badge={a.is_default ? 'generic' : a.own_columns ? 'own' : 'inherit'}
              badgeLabel={a.is_default ? t('boardSettings.badgeGeneric') : a.own_columns ? t('boardSettings.badgeOwn') : t('boardSettings.badgeInherit')}
            />
          ))}
          <div className="mt-auto pt-2">
            <button
              type="button"
              onClick={() => setCreatingArea(true)}
              className="mx-2 mb-1 flex h-10 w-[calc(100%-1rem)] cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-accent bg-transparent text-[13px] font-extrabold text-accent-text"
            >
              <Icon name="aggiungi" size={14} />
              {t('boardSettings.newArea')}
            </button>
          </div>
        </nav>

        <main className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center gap-3.5">
              {paneTile}
              <span className="min-w-0 flex-[1_1_240px]">
                <h2 className="m-0 truncate text-xl font-extrabold">{area ? area.name : project ? project.project : t('boardSettings.generalTitle')}</h2>
                <span className="text-[13px] text-muted">{pane.kind}</span>
              </span>
              {project && !project.own_columns && (
                <Button variant="primary" onClick={() => actions.customize.mutate(project.project_id, { onError })} disabled={actions.customize.isPending}>
                  {t('boardSettings.customize')}
                </Button>
              )}
              {area && !area.own_columns && (
                <Button variant="primary" onClick={() => actions.customizeArea.mutate(area.area_id, { onError })} disabled={actions.customizeArea.isPending}>
                  {t('boardSettings.customizeArea')}
                </Button>
              )}
            </div>
            <div className={cn('flex flex-col gap-0.5 rounded-xl p-3.5', pane.tone)}>
              <strong className="text-sm">{pane.title}</strong>
              <span className="text-[13px] opacity-90">{pane.hint}</span>
            </div>
            <div className="flex flex-wrap items-end gap-5">
              <div className="min-w-[260px] flex-[1_1_260px]">
                <NameField
                  key={`${scopeKey}-${currentName}`}
                  label={area ? t('boardSettings.areaName') : t('boardSettings.name')}
                  initial={currentName}
                  placeholder={project ? general.name : undefined}
                  hint={area ? (area.is_default ? t('boardSettings.genericNote') : t('boardSettings.nameHintArea')) : project ? t('boardSettings.nameHintProject') : t('boardSettings.nameHintGeneral')}
                  onSave={(value) => value !== currentName && (value !== '' || !area) && actions.rename.mutate({ project_id: projectId, area_id: areaId, name: value }, { onError })}
                />
              </div>
              {area && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-bold text-text2">{t('boardSettings.color')}</span>
                  <ColorPicker
                    color={area.color}
                    label={t('boardSettings.areaColor', { name: area.name })}
                    title={t('boardSettings.color')}
                    auto={{ label: t('boardSettings.areaColorAuto'), preview: <AreaTile color={null} size={22} radius={6} /> }}
                    onChange={(color) => actions.updateArea.mutate({ id: area.area_id, color }, { onError })}
                    triggerClassName="rounded-[10px] p-0.5 hover:bg-inset"
                    trigger={<AreaTile color={area.color} size={40} radius={10} />}
                  />
                </div>
              )}
            </div>
          </section>

          <ColumnsEditor
            key={scopeKey}
            columns={columns}
            locked={locked}
            scope={{ projectId, areaId }}
            onReset={project?.own_columns || area?.own_columns ? () => setConfirmReset(true) : undefined}
          />

          {area && !area.is_default && (
            <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-fail-fg/40 bg-surface px-5 py-4">
              <span className="min-w-[220px] flex-1">
                <strong className="block text-sm">{t('boardSettings.deleteArea')}</strong>
                <span className="text-[13px] text-muted">{t('boardSettings.deleteAreaNote')}</span>
              </span>
              <Button variant="dangerSoft" onClick={() => setConfirmDeleteArea(true)}>{t('boardSettings.deleteArea')}</Button>
            </section>
          )}
        </main>
      </div>

      <FormDialog open={creatingArea} onOpenChange={setCreatingArea} title={t('boardSettings.newAreaTitle')} description={t('boardSettings.areaHint')}>
        <div className="flex flex-col gap-4">
          <h2 className="m-0 text-base font-extrabold">{t('boardSettings.newAreaTitle')}</h2>
          <label className="flex flex-col gap-1.5 text-[13px] font-bold text-text2">
            {t('boardSettings.areaName')}
            <input
              autoFocus
              value={areaName}
              maxLength={60}
              placeholder={t('boardSettings.areaPlaceholder')}
              onChange={(e) => setAreaName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && createArea()}
              className="h-11 rounded-[10px] border border-strong bg-surface px-3 text-[15px] font-bold text-text"
            />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-bold text-text2">{t('boardSettings.color')}</span>
            <div className="flex flex-wrap gap-1.5">
              {GROUP_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={t('colors.label', { name: t(`colors.${c}`) })}
                  aria-pressed={c === areaColor}
                  onClick={() => setAreaColor(c)}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-[10px] border-2"
                  style={{ background: `var(--g-${c}-bg)`, borderColor: c === areaColor ? 'var(--text)' : 'transparent' }}
                >
                  <span className="size-3.5 rounded-full" style={{ background: `var(--g-${c})` }} />
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setCreatingArea(false)}>{t('common.cancel')}</Button>
            <Button variant="primary" onClick={createArea} disabled={!areaName.trim() || actions.createArea.isPending}>{t('boardSettings.createArea')}</Button>
          </div>
        </div>
      </FormDialog>

      {(project || area) && (
        <ConfirmDialog
          open={confirmReset}
          onOpenChange={setConfirmReset}
          title={t('boardSettings.resetConfirm')}
          body={t('boardSettings.resetBody', { project: project?.project ?? area?.name })}
          confirmLabel={t('boardSettings.reset')}
          pending={actions.reset.isPending || actions.resetArea.isPending}
          onConfirm={() =>
            project
              ? actions.reset.mutate(project.project_id, { onSuccess: () => setConfirmReset(false), onError })
              : area && actions.resetArea.mutate(area.area_id, { onSuccess: () => setConfirmReset(false), onError })
          }
        />
      )}

      {area && !area.is_default && (
        <ConfirmDialog
          open={confirmDeleteArea}
          onOpenChange={setConfirmDeleteArea}
          title={t('boardSettings.deleteAreaTitle', { name: area.name })}
          body={t('boardSettings.deleteAreaBody', { count: area.tasks_count })}
          confirmLabel={t('boardSettings.deleteArea')}
          confirmVariant="danger"
          pending={actions.deleteArea.isPending}
          onConfirm={() => actions.deleteArea.mutate(area.area_id, { onSuccess: () => { setConfirmDeleteArea(false); setScope(null) }, onError })}
        />
      )}
    </Screen>
  )
}
