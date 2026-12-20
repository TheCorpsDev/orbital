import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useGroups } from '@/api/groups'
import { useCreateProject, useDeleteProject, useManagedProjects, useReorderProjects, useUpdateProject } from '@/api/projects'
import { useRepositories, useUpdateRepository } from '@/api/repositories'
import { useRoles } from '@/api/roles'
import { Check } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Icon } from '@/components/ui/Icon'
import { DropdownButton } from '@/components/ui/Menu'
import { Modal } from '@/components/ui/Modal'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { Sortable, type SortableHandleProps } from '@/components/ui/Sortable'
import { EmptyState, RowsSkeleton } from '@/components/ui/States'
import { projectColor } from '@/lib/projectColor'
import { GROUP_COLORS, type ManagedProject } from '@/types/api'

/** Scheda di un progetto: maniglia per riordinare, colore, impostazioni, elimina e repository con ruolo e «Sposta in…». */
function ProjectCard({ project, all, handle }: { project: ManagedProject; all: ManagedProject[]; handle: SortableHandleProps }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const update = useUpdateProject()
  const remove = useDeleteProject()
  const updateRepo = useUpdateRepository()
  const roles = useRoles()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))
  const saved = () => toast.success(t('project.saved'))
  const color = projectColor(project)

  return (
    <div className="card gi">
      <div className="row wrap" style={{ padding: '14px 16px', gap: 12 }}>
        <button type="button" {...handle} aria-label={t('dashboard.moveNamed', { name: project.name })}>
          <Icon name="grip" />
        </button>
        <ProjectTile name={project.name} color={color} logo={project.logo_url} size={36} radius={11} />
        <div className="col grow" style={{ minWidth: 140 }}>
          <span className="md">{project.name}</span>
          <span className="muted sm">
            {project.groups.map((g) => g.name).join(', ') || t('projects.noTags')} · {t('projects.tasksCount', { count: project.tasks_count })}
          </span>
        </div>
        <DropdownButton
          label={`${t('project.colorLabel')}: ${project.color ? t(`colors.${project.color}`) : t('settings.projectColorAutoShort')}`}
          items={[
            { label: t('settings.projectColorAutoShort'), on: !project.color, onSelect: () => update.mutate({ id: project.id, color: null }, { onSuccess: saved, onError }) },
            ...GROUP_COLORS.map((c) => ({ label: t(`colors.${c}`), dot: `d-${c}`, on: project.color === c, onSelect: () => update.mutate({ id: project.id, color: c }, { onSuccess: saved, onError }) })),
          ]}
        />
        <Button size="sm" onClick={() => navigate(`/progetti/${project.id}?tab=impostazioni`)}>
          {t('settings.title')}
        </Button>
        <button
          type="button"
          className="ibtn q"
          aria-label={t('projects.deleteNamed', { name: project.name })}
          title={project.repositories.length > 0 ? t('projects.notEmpty') : t('projects.deleteNamed', { name: project.name })}
          onClick={() => (project.repositories.length ? toast.error(t('projects.notEmpty')) : setConfirmDelete(true))}
        >
          <Icon name="trash" />
        </button>
      </div>
      <div className="list" style={{ borderTop: '1px solid var(--line)' }}>
        {project.repositories.length ? (
          project.repositories.map((r) => (
            <div key={r.id} className="item tight" style={{ cursor: 'default', flexWrap: 'wrap' }}>
              <Icon name={r.is_private ? 'lock' : 'globe'} size="s" className="muted" />
              <span className="mono sm grow ellipsis">{r.name}</span>
              <DropdownButton
                label={r.role ?? '—'}
                items={(roles.data ?? []).map((role) => ({ label: role.name, on: r.role_id === role.id, onSelect: () => updateRepo.mutate({ id: r.id, role_id: role.id }, { onSuccess: saved, onError }) }))}
              />
              <DropdownButton
                label={t('projects.moveTo')}
                items={[
                  ...all.filter((p) => p.id !== project.id).map((p) => ({ label: p.name, onSelect: () => updateRepo.mutate({ id: r.id, project_id: p.id }, { onSuccess: () => toast.success(t('projects.moved')), onError }) })),
                  '-',
                  { label: t('projects.ownProject'), icon: 'plus' as const, onSelect: () => updateRepo.mutate({ id: r.id, own_project: true }, { onSuccess: () => toast.success(t('projects.moved')), onError }) },
                ]}
              />
            </div>
          ))
        ) : (
          <div className="item muted sm">{t('projects.noRepos')}</div>
        )}
      </div>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('projects.deleteTitle', { name: project.name })}
        body={t('projects.deleteBody', { count: project.tasks_count })}
        confirmLabel={t('projects.delete')}
        confirmVariant="danger"
        pending={remove.isPending}
        onConfirm={() => remove.mutate(project.id, { onSuccess: () => { setConfirmDelete(false); toast.success(t('projects.deleted')) }, onError })}
      />
    </div>
  )
}

/** Impostazioni › Progetti: crea progetti, unisce più repository (codice, deploy, documentazione) e li assegna ai tag. */
export function ProjectsSection() {
  const { t } = useTranslation()
  const projects = useManagedProjects()
  const repos = useRepositories({ followed: true })
  const groups = useGroups()
  const create = useCreateProject()
  const reorder = useReorderProjects()
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<number[]>([])
  const [tags, setTags] = useState<number[]>([])
  const [creating, setCreating] = useState(false)

  const submit = () => {
    if (!name.trim() || !picked.length) return
    create.mutate(
      { name: name.trim(), repository_ids: picked, group_ids: tags },
      {
        onSuccess: () => { setName(''); setPicked([]); setTags([]); setCreating(false); toast.success(t('projects.created')) },
        onError: (err) => toast.error(errorMessage(err, t('common.genericError'))),
      },
    )
  }
  // Lo stesso ordine del widget Progetti e della barra laterale: trascinando qui cambia ovunque.
  const moveTo = (from: number, to: number) => {
    const ids = (projects.data ?? []).map((p) => p.id)
    const [m] = ids.splice(from, 1)
    ids.splice(to, 0, m)
    reorder.mutate(ids, { onError: (e) => toast.error(errorMessage(e, t('common.genericError'))) })
  }
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  return (
    <>
      <div className="row wrap" style={{ gap: 10 }}>
        <p className="t2 grow" style={{ lineHeight: 1.55, minWidth: 240, margin: 0 }}>{t('projects.newHint')}</p>
        <Button variant="primary" onClick={() => setCreating(true)}>
          <Icon name="plus" size="s" />
          {t('projects.new')}
        </Button>
      </div>
      <Modal
        open={creating}
        onOpenChange={setCreating}
        title={t('projects.new')}
        icon="folder"
        footer={
          <>
            <Button size="lg" onClick={() => setCreating(false)}>{t('common.cancel')}</Button>
            <Button size="lg" variant="primary" disabled={create.isPending || !name.trim() || !picked.length} onClick={submit}>{t('projects.create')}</Button>
          </>
        }
      >
        <p className="t2 sm" style={{ lineHeight: 1.5, margin: 0 }}>{t('projects.newHint')}</p>
        <div className="col" style={{ gap: 6 }}>
          <label className="label" htmlFor="np-name" style={{ margin: 0 }}>{t('projects.name')}</label>
          <input id="np-name" className="field" maxLength={100} placeholder={t('projects.namePlaceholder')} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="col" style={{ gap: 6 }}>
          <span className="label" style={{ margin: 0 }}>{t('projects.pickRepos')}</span>
          <div className="card list gi" style={{ maxHeight: 240, overflow: 'auto' }}>
            {(repos.data ?? []).map((r) => (
              <button key={r.id} type="button" className="item tight" onClick={() => setPicked(toggle(picked, r.id))}>
                <Check on={picked.includes(r.id)} label={r.name} onChange={() => setPicked(toggle(picked, r.id))} />
                <span className="mono sm grow">{r.name}</span>
              </button>
            ))}
          </div>
          <span className="muted sm">{t('projects.pickReposHint')}</span>
        </div>
        <div className="col" style={{ gap: 6 }}>
          <span className="label" style={{ margin: 0 }}>{t('projects.tagsLabel')}</span>
          <div className="row wrap" style={{ gap: 6 }}>
            {(groups.data ?? []).map((g) => (
              <Chip key={g.id} pressed={tags.includes(g.id)} onClick={() => setTags(toggle(tags, g.id))}>
                <span className="dot" style={{ background: `var(--g-${g.color})` }} />
                {g.name}
              </Chip>
            ))}
          </div>
        </div>
      </Modal>
      {projects.isPending ? (
        <div className="card gi"><RowsSkeleton rows={4} /></div>
      ) : projects.data && projects.data.length > 0 ? (
        <Sortable
          className="col plist"
          items={projects.data}
          keyOf={(p) => p.id}
          onMove={moveTo}
          render={(p, _i, handle) => <ProjectCard project={p} all={projects.data ?? []} handle={handle} />}
        />
      ) : (
        <div className="card"><EmptyState icon="folder" title={t('projects.empty')} /></div>
      )}
    </>
  )
}
