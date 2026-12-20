import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useCreateGroup, useUpdateGroup } from '@/api/groups'
import { Button } from '@/components/ui/Button'
import { useManagedProjects, useUpdateProject } from '@/api/projects'
import { LookPicker } from '@/components/ui/LookPicker'
import type { Group, GroupColor, LabelIconName } from '@/types/api'
import { cn } from '@/lib/utils'

interface GroupEditorProps {
  /** Insieme da modificare; null per crearne uno nuovo. */
  group: Group | null
  onDone?: (group: Group) => void
  onCancel?: () => void
  /** Senza cornice blu, per l'uso dentro una finestra. */
  bare?: boolean
}

/**
 * Modulo di un tag: nome, colore (8 campioni) e descrizione facoltativa.
 */
export function GroupEditor({ group, onDone, onCancel }: GroupEditorProps) {
  const { t } = useTranslation()
  const create = useCreateGroup()
  const update = useUpdateGroup()
  // Lo stato parte dall'insieme ricevuto: chi usa il pannello cambia `key` per ricaricarlo.
  const [name, setName] = useState(group?.name ?? '')
  const [color, setColor] = useState<GroupColor>(group?.color ?? 'green')
  const [icon, setIcon] = useState<LabelIconName>(group?.icon ?? 'tag')
  const [description, setDescription] = useState(group?.description ?? '')
  const projects = useManagedProjects()
  const updateProject = useUpdateProject()
  const initial = (projects.data ?? []).filter((p) => group && p.groups.some((g) => g.id === group.id)).map((p) => p.id)
  const [picked, setPicked] = useState<number[] | null>(null)
  const selected = picked ?? initial

  const reset = () => {
    setName('')
    setColor('green')
    setIcon('tag')
    setDescription('')
    onCancel?.()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const input = { name: name.trim(), color, icon, description: description.trim() || null }
    const options = {
      onSuccess: (saved: Group) => {
        toast.success(group ? t('settings.groupSaved') : t('settings.groupCreated'))
        // I progetti scelti ricevono (o perdono) il tag.
        for (const p of projects.data ?? []) {
          const has = p.groups.some((g) => g.id === saved.id)
          const want = selected.includes(p.id)
          if (has === want) continue
          const ids = p.groups.map((g) => g.id).filter((id) => id !== saved.id)
          updateProject.mutate({ id: p.id, group_ids: want ? [...ids, saved.id] : ids })
        }
        if (!group) {
          setName('')
          setDescription('')
        }
        onDone?.(saved)
      },
      onError: (error: unknown) => toast.error(errorMessage(error, t('common.genericError'))),
    }
    if (group) update.mutate({ id: group.id, ...input }, options)
    else create.mutate(input, options)
  }


  return (
    <form onSubmit={submit} className="col" style={{ gap: 16 }}>
      <div className="col" style={{ gap: 6 }}>
        <label className="label" htmlFor="grp-name" style={{ margin: 0 }}>{t('settings.name')}</label>
        <input id="grp-name" className="field" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <LookPicker color={color} icon={icon} onColor={setColor} onIcon={setIcon} />
      <div className="col" style={{ gap: 6 }}>
        <label className="label" htmlFor="grp-desc" style={{ margin: 0 }}>{t('settings.description')}</label>
        <input id="grp-desc" className="field" maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} />
        <span className="muted sm">{t('settings.descriptionHint')}</span>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="label" style={{ margin: 0 }}>{t('settings.tagProjects')}</span>
        <div className="row wrap" style={{ gap: 6 }}>
          {(projects.data ?? []).map((p) => (
            <button key={p.id} type="button" className={cn('chip', selected.includes(p.id) && 'on')} aria-pressed={selected.includes(p.id)} onClick={() => setPicked(selected.includes(p.id) ? selected.filter((x) => x !== p.id) : [...selected, p.id])}>
              {p.name}
            </button>
          ))}
        </div>
        <span className="muted sm">{t('settings.tagProjectsHint')}</span>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
        <Button size="lg" onClick={reset}>{t('common.cancel')}</Button>
        <Button size="lg" type="submit" variant="primary" disabled={create.isPending || update.isPending || !name.trim()}>
          {group ? t('settings.saveGroup') : t('settings.createGroup')}
        </Button>
      </div>
    </form>
  )
}
