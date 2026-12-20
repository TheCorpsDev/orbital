import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useRepositories } from '@/api/repositories'
import { useCreateRole, useDeleteRole, useReorderRoles, useRoles, useUpdateRole } from '@/api/roles'
import { Badge } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { LabelManager } from '@/components/ui/LabelManager'
import { LookDialog } from '@/components/ui/LookDialog'
import { LookPicker } from '@/components/ui/LookPicker'
import { Modal } from '@/components/ui/Modal'
import { RowsSkeleton } from '@/components/ui/States'
import { cn } from '@/lib/utils'
import type { GroupColor, LabelIconName, RepositoryRole } from '@/types/api'

/** Impostazioni › Ruoli dei repository: elenco riordinabile con tessera, ruolo predefinito, modifica ed elimina. */
export function RolesSection() {
  const { t } = useTranslation()
  const roles = useRoles()
  const repos = useRepositories({ followed: true })
  const create = useCreateRole()
  const update = useUpdateRole()
  const remove = useDeleteRole()
  const reorder = useReorderRoles()
  const [editing, setEditing] = useState<RepositoryRole | 'new' | null>(null)
  const [look, setLook] = useState<RepositoryRole | null>(null)
  const [toDelete, setToDelete] = useState<RepositoryRole | null>(null)
  const [moveTo, setMoveTo] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [color, setColor] = useState<GroupColor>('blue')
  const [icon, setIcon] = useState<LabelIconName>('layers')
  const [description, setDescription] = useState('')
  const [showRepos, setShowRepos] = useState(false)
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))

  if (roles.isPending || !roles.data) return <div className="card gi"><RowsSkeleton rows={4} /></div>
  const list = roles.data
  const reposOf = (id: number) => (repos.data ?? []).filter((r) => r.role_id === id)
  const open = (r: RepositoryRole | 'new') => {
    setEditing(r)
    setName(r === 'new' ? '' : r.name)
    setColor(r === 'new' ? 'blue' : r.color)
    setIcon(r === 'new' ? 'layers' : r.icon)
    setDescription(r === 'new' ? '' : (r.description ?? ''))
    setShowRepos(false)
  }
  const dup = list.some((r) => r.name.toLowerCase() === name.trim().toLowerCase() && (editing === 'new' || r.id !== editing?.id))
  const save = () => {
    const next = name.trim()
    if (!next || dup) return
    const done = { onSuccess: () => { setEditing(null); toast.success(editing === 'new' ? t('roles.created') : t('roles.saved')) }, onError }
    if (editing === 'new') create.mutate({ name: next, color, icon, description: description.trim() || null }, done)
    else if (editing) update.mutate({ id: editing.id, name: next, color, icon, description: description.trim() || null }, done)
  }
  const others = list.filter((r) => r.id !== toDelete?.id)
  const inUse = (toDelete?.repositories_count ?? 0) > 0
  const target = moveTo ?? list.find((r) => r.is_main)?.id ?? null

  return (
    <>
      <LabelManager
        intro={t('roles.hint')}
        eyebrow={t('roles.eyebrow')}
        newLabel={t('roles.new')}
        onNew={() => open('new')}
        note={t('roles.note')}
        onReorder={(from, to) => {
          const ids = list.map((r) => r.id)
          const [m] = ids.splice(from, 1)
          ids.splice(to, 0, m)
          reorder.mutate(ids)
        }}
        rows={list.map((r) => {
          const used = reposOf(r.id)
          const projects = [...new Set(used.map((x) => x.project?.name).filter(Boolean))]
          return {
            key: r.id,
            title: r.name,
            lead: (
              <button type="button" className={cn('ltile lpick', `pc-${r.color}`)} aria-label={t('settings.changeLook', { name: r.name })} title={t('settings.changeLookShort')} onClick={() => setLook(r)}>
                <Icon name={r.icon} size="s" />
              </button>
            ),
            badge: r.is_main ? <Badge tone="b-acc">{t('roles.main')}</Badge> : null,
            sub: `${r.description || t('settings.noDescription')} · ${used.length ? t('roles.reposList', { count: used.length, projects: projects.join(', ') }) : t('roles.noRepos')}`,
            onEdit: () => open(r),
            onDelete: r.is_main ? undefined : () => { setToDelete(r); setMoveTo(null) },
            lockHint: t('roles.lockHint'),
          }
        })}
      />
      {look ? (
        <LookDialog
          key={look.id}
          open
          onOpenChange={(o) => !o && setLook(null)}
          name={look.name}
          kind={t('roles.kind')}
          color={look.color}
          icon={look.icon}
          onSave={(c, i) => update.mutate({ id: look.id, color: c, icon: i }, { onSuccess: () => { setLook(null); toast.success(t('settings.lookSave')) }, onError })}
        />
      ) : null}
      <Modal
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === 'new' ? t('roles.new') : t('roles.edit')}
        icon="layers"
        footer={
          <>
            <Button size="lg" onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
            <Button size="lg" variant="primary" disabled={create.isPending || update.isPending || !name.trim() || dup} onClick={save}>
              {editing === 'new' ? t('roles.create') : t('roles.save')}
            </Button>
          </>
        }
      >
        <div className="col" style={{ gap: 6 }}>
          <label className="label" htmlFor="role-name" style={{ margin: 0 }}>{t('roles.name')}</label>
          <input id="role-name" className="field" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('roles.namePlaceholder')} autoFocus />
          {dup ? <span className="c-fail sm">{t('roles.nameTaken')}</span> : null}
        </div>
        <LookPicker color={color} icon={icon} onColor={setColor} onIcon={setIcon} />
        <div className="col" style={{ gap: 6 }}>
          <label className="label" htmlFor="role-desc" style={{ margin: 0 }}>{t('settings.description')}</label>
          <input id="role-desc" className="field" maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('roles.descriptionPlaceholder')} />
          <span className="muted sm">{t('roles.descriptionHint')}</span>
        </div>
        {editing && editing !== 'new' ? (
          <div className="col" style={{ gap: 6 }}>
            <button type="button" className="row" style={{ appearance: 'none', border: 0, background: 'none', font: 'inherit', color: 'inherit', cursor: 'pointer', padding: '4px 0', gap: 8 }} aria-expanded={showRepos} onClick={() => setShowRepos(!showRepos)}>
              <span className="label grow" style={{ margin: 0, textAlign: 'left' }}>{t('roles.reposWithRole', { count: reposOf(editing.id).length })}</span>
              <Icon name={showRepos ? 'up' : 'down'} size="s" className="muted" />
            </button>
            {!showRepos ? null : reposOf(editing.id).length ? (
              <div className="card list gi fade">
                {reposOf(editing.id).map((x) => (
                  <div key={x.id} className="item tight" style={{ cursor: 'default' }}>
                    <Icon name={x.is_private ? 'lock' : 'globe'} size="s" className="muted" />
                    <span className="mono sm grow ellipsis">{x.name}</span>
                    <span className="muted xs">{x.project?.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="muted sm">{t('roles.noReposUse')}</span>
            )}
            <span className="muted sm">{t('roles.changeFromProjects')}</span>
          </div>
        ) : null}
      </Modal>
      <Modal
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={t('roles.deleteTitle', { name: toDelete?.name ?? '' })}
        icon="trash"
        footer={
          <>
            <Button size="lg" onClick={() => setToDelete(null)}>{t('common.cancel')}</Button>
            <Button
              size="lg"
              variant="danger"
              disabled={remove.isPending}
              onClick={() =>
                toDelete &&
                remove.mutate(
                  { id: toDelete.id, moveTo: inUse ? (target ?? undefined) : undefined },
                  { onSuccess: () => { setToDelete(null); toast.success(t('roles.deleted')) }, onError },
                )
              }
            >
              {t('common.delete')}
            </Button>
          </>
        }
      >
        {inUse ? (
          <>
            <p className="t2" style={{ margin: 0 }}>{t('roles.deleteInUse', { count: toDelete?.repositories_count ?? 0 })}</p>
            <div className="col" style={{ gap: 6 }}>
              <span className="label" style={{ margin: 0 }}>{t('roles.moveTo')}</span>
              <div className="row wrap" style={{ gap: 6 }}>
                {others.map((r) => (
                  <button key={r.id} type="button" className={cn('chip', target === r.id && 'on')} onClick={() => setMoveTo(r.id)}>
                    {r.name}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <p className="t2" style={{ margin: 0 }}>{t('roles.deleteBody')}</p>
        )}
      </Modal>
    </>
  )
}
