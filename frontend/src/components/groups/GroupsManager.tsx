import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useDeleteGroup, useGroups, useReorderGroups, useUpdateGroup } from '@/api/groups'
import { useManagedProjects } from '@/api/projects'
import { Icon } from '@/components/ui/Icon'
import { LookDialog } from '@/components/ui/LookDialog'
import { errorMessage } from '@/api/client'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { LabelManager } from '@/components/ui/LabelManager'
import { Modal } from '@/components/ui/Modal'
import { RowsSkeleton } from '@/components/ui/States'
import type { Group } from '@/types/api'
import { GroupEditor } from './GroupEditor'

/** Impostazioni › Tag: elenco riordinabile con tessera colorata, modifica ed elimina. */
export function GroupsManager() {
  const { t } = useTranslation()
  const groups = useGroups()
  const reorder = useReorderGroups()
  const remove = useDeleteGroup()
  const update = useUpdateGroup()
  const projects = useManagedProjects()
  const [look, setLook] = useState<Group | null>(null)
  const [editing, setEditing] = useState<Group | null>(null)
  const [creating, setCreating] = useState(false)
  const [toDelete, setToDelete] = useState<Group | null>(null)
  const close = () => {
    setEditing(null)
    setCreating(false)
  }
  if (!groups.data) return <div className="card gi"><RowsSkeleton rows={4} /></div>
  const list = groups.data

  return (
    <>
      <LabelManager
        intro={t('settings.tagsIntro')}
        eyebrow={t('settings.yourGroups')}
        newLabel={t('settings.newGroup')}
        onNew={() => setCreating(true)}
        onReorder={(from, to) => {
          const ids = list.map((g) => g.id)
          const [m] = ids.splice(from, 1)
          ids.splice(to, 0, m)
          reorder.mutate(ids)
        }}
        rows={list.map((g) => ({
          key: g.id,
          title: g.name,
          lead: (
            <button type="button" className={`ltile lpick pc-${g.color}`} aria-label={t('settings.changeLook', { name: g.name })} title={t('settings.changeLookShort')} onClick={() => setLook(g)}>
              <Icon name={g.icon} size="s" />
            </button>
          ),
          sub: `${g.description || t('settings.noDescription')} · ${(projects.data ?? []).filter((p) => p.groups.some((x) => x.id === g.id)).map((p) => p.name).join(', ') || t('settings.noProjects')}`,
          onEdit: () => setEditing(g),
          onDelete: () => setToDelete(g),
        }))}
      />
      {look ? (
        <LookDialog
          key={look.id}
          open
          onOpenChange={(o) => !o && setLook(null)}
          name={look.name}
          kind={t('settings.tagKind')}
          color={look.color}
          icon={look.icon}
          onSave={(c, i) => update.mutate({ id: look.id, color: c, icon: i }, { onSuccess: () => { setLook(null); toast.success(t('settings.lookSave')) }, onError: (e) => toast.error(errorMessage(e, t('common.genericError'))) })}
        />
      ) : null}
      <Modal open={creating || editing !== null} onOpenChange={(open) => !open && close()} title={editing ? t('settings.editGroup') : t('settings.newGroup')} icon="tag">
        <GroupEditor key={editing?.id ?? 'new'} bare group={editing} onDone={close} onCancel={close} />
      </Modal>
      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={t('settings.deleteConfirmTitle', { name: toDelete?.name ?? '' })}
        body={t('settings.deleteConfirmBody')}
        confirmLabel={t('common.delete')}
        confirmVariant="danger"
        pending={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSuccess: () => { toast.success(t('settings.groupDeleted')); setToDelete(null) } })}
      />
    </>
  )
}
