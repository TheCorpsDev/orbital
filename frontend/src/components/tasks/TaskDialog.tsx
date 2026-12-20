import { useEffect, useRef, useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useIssues } from '@/api/issues'
import { useOverview } from '@/api/projects'
import { columnByCategory, columnsFor, useBoards } from '@/api/boards'
import { usePullRequests } from '@/api/pullRequests'
import { useChecklist, useCreateTask, useDeleteTask, useTask, useUpdateTask, useAttachments, type TaskInput } from '@/api/tasks'
import { ChecklistItems } from '@/components/tasks/ChecklistItems'
import { DescriptionField } from '@/components/tasks/DescriptionField'
import { Check, Field } from '@/components/ui/Bits'
import { PRIO_DOT } from '@/components/ui/bitsData'
import { Segmented } from '@/components/ui/Chip'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { useLayout } from '@/hooks/useLayout'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Icon } from '@/components/ui/Icon'
import { SelectMenu } from '@/components/ui/SelectMenu'
import { Skeleton } from '@/components/ui/States'
import { useTaskDialog } from '@/stores/taskDialog'
import { useVoiceDialog } from '@/stores/voiceDialog'
import { completeStoredDraft, useVoiceInApp } from '@/api/ai'
import { TASK_TYPES, type Task, type TaskPriority, type TaskStatus, type TaskType } from '@/types/api'
import { when } from '@/lib/format'
import { projectColor } from '@/lib/projectColor'
import { ownerKey, parseOwner, type OwnerKey } from '@/lib/owner'
import { useGroups } from '@/api/groups'
import { OwnerSelect } from './OwnerSelect'
import { ColumnBadge } from './ColumnDot'
import { ProjectTile } from '@/components/ui/ProjectTile'
import type { GroupSummary, ProjectSummary } from '@/types/api'
import { TaskAttachments } from './TaskAttachments'
import { cn } from '@/lib/utils'

const COL_DOT = { todo: 'd-info', in_progress: 'd-warn', review: 'd-acc', done: 'd-ok', released: 'd-violet' } as const

interface FormState {
  /** Progetto o area ("r:12", "a:3"). */
  owner: OwnerKey
  /** Nuovo task per più progetti (una copia per progetto). */
  many: boolean
  projectIds: number[]
  title: string
  description: string
  status: TaskStatus
  column: number
  priority: TaskPriority
  type: TaskType
  link: string
}

/** Valori del modulo a partire da un task o dai dati di partenza. */
function initialForm(task: Task | undefined, prefill: Partial<TaskInput>): FormState {
  return {
    owner: ownerKey(task?.project?.id ?? prefill.project_id, task?.area_id ?? prefill.area_id),
    many: !task && (prefill.project_ids?.length ?? 0) >= 2,
    projectIds: prefill.project_ids ?? [],
    title: task?.title ?? prefill.title ?? '',
    description: task?.description ?? prefill.description ?? '',
    status: task?.status ?? prefill.status ?? 'todo',
    column: task?.board_column_id ?? prefill.board_column_id ?? 0,
    priority: task?.priority ?? prefill.priority ?? 'medium',
    type: task?.type ?? prefill.type ?? 'fix',
    link: task?.pull_request ? `pr:${task.pull_request.id}` : task?.issue ? `issue:${task.issue.id}` : prefill.pull_request_id ? `pr:${prefill.pull_request_id}` : prefill.issue_id ? `issue:${prefill.issue_id}` : '',
  }
}

/** Porta nel modulo i valori arrivati dal server, tranne i campi già modificati a mano. */
function adoptFresh(form: FormState, seed: FormState, fresh: FormState): FormState {
  const untouched = (Object.keys(fresh) as (keyof FormState)[]).filter((key) => form[key] === seed[key])
  return { ...form, ...Object.fromEntries(untouched.map((key) => [key, fresh[key]])) }
}

/** Contenuto della finestra. `partial`: il task viene ancora dalle liste, il dettaglio è in arrivo. */
function TaskForm({ task, partial, prefill, onClose }: { task?: Task; partial: boolean; prefill: Partial<TaskInput>; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const [form, setForm] = useState<FormState>(() => initialForm(task, prefill))
  // Valori delle liste con cui si è aperto il modulo, finché non arriva il dettaglio.
  const [seed, setSeed] = useState(() => (partial ? initialForm(task, prefill) : null))
  if (seed && !partial && task) {
    setSeed(null)
    setForm((current) => adoptFresh(current, seed, initialForm(task, prefill)))
  }
  const [newItems, setNewItems] = useState<string[]>(prefill.checklist ?? [])
  const [item, setItem] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  // Lo storico dei movimenti è chiuso finché non lo apri.
  const [activityOpen, setActivityOpen] = useState(false)
  const [askApply, setAskApply] = useState(false)
  const overview = useOverview()
  const groups = useGroups()
  const boards = useBoards()
  // Senza progetto né area il task nuovo va nella board generica «Idee e attività».
  const defaultArea = boards.data?.areas.find((x) => x.is_default)
  const owner: OwnerKey = form.owner || (!task && defaultArea ? `a:${defaultArea.area_id}` : '')
  const { projectId, areaId } = parseOwner(form.many ? '' : owner)
  // Più progetti: le copie vanno nella colonna con lo stesso significato, quindi si sceglie tra quelle generali.
  const columns = columnsFor(boards.data, projectId, areaId)
  // Colonna effettiva: quella scelta se è della board del progetto, altrimenti quella con lo stesso significato.
  const columnId = columns.some((c) => c.id === form.column) ? form.column : (columnByCategory(columns, form.status)?.id ?? 0)
  const prs = usePullRequests({ projectId: projectId ?? undefined }, projectId !== null)
  const issues = useIssues({ projectId: projectId ?? undefined })
  const create = useCreateTask()
  const update = useUpdateTask(task?.id ?? 0)
  const remove = useDeleteTask()
  const checklist = useChecklist(task?.id ?? 0)
  const attachments = useAttachments()
  const voiceInApp = useVoiceInApp()
  const openVoice = useVoiceDialog((s) => s.openVoice)
  const draftId = useTaskDialog((s) => s.draftId)
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }))
  const onError = (e: unknown) => toast.error(errorMessage(e, t('common.genericError')))

  const items = task?.checklist ?? newItems.map((text, i) => ({ id: -i - 1, text, done: false }))
  const done = partial ? (task?.checklist_done ?? 0) : items.filter((i) => i.done).length
  const total = partial ? (task?.checklist_total ?? 0) : items.length
  const pct = total ? Math.round((done / total) * 100) : 0

  const linkOptions = [
    { value: '', label: t('task.noLink') },
    ...(prs.data ?? []).map((pr) => ({ value: `pr:${pr.id}`, label: `PR #${pr.number} · ${pr.dependency ? `${pr.dependency} ${pr.to}` : pr.title}` })),
    ...(issues.data ?? []).filter((i) => i.repository?.project_id === projectId).map((i) => ({ value: `issue:${i.id}`, label: `Issue #${i.number} · ${i.title}` })),
  ]
  // La PR/issue di partenza potrebbe essere già chiusa: resta selezionabile.
  if (form.link && !linkOptions.some((o) => o.value === form.link)) {
    const label = task?.pull_request ? `PR #${task.pull_request.number}` : task?.issue ? `Issue #${task.issue.number}` : form.link
    linkOptions.push({ value: form.link, label })
  }

  const addItem = (e: FormEvent) => {
    e.preventDefault()
    const text = item.trim()
    // Con il dettaglio in arrivo il testo resta nel campo: la risposta in volo coprirebbe la voce nuova.
    if (!text || partial) return
    if (task) checklist.add.mutate(text, { onError })
    else setNewItems((list) => [...list, text])
    setItem('')
  }

  const save = (applyToGroup?: boolean) => {
    // Prima del dettaglio i valori potrebbero essere vecchi: non si sovrascrive il server.
    if (partial) return
    if (form.many && form.projectIds.length < 2) return toast.error(t('owner.needTwo'))
    if (!form.many && !projectId && !areaId) return toast.error(t('owner.choose'))
    if (!form.title.trim()) return toast.error(t('task.needTitle'))

    // Copia di un gruppo: chiedere se applicare titolo, descrizione e priorità anche alle altre.
    const shared = task && (form.title.trim() !== task.title || (form.description.trim() || null) !== task.description || form.priority !== task.priority)
    if (task?.group && shared && applyToGroup === undefined) return setAskApply(true)

    const [kind, id] = projectId ? form.link.split(':') : ['', '']
    const payload: TaskInput = {
      ...(form.many ? { project_ids: form.projectIds } : projectId ? { project_id: projectId } : { area_id: areaId }),
      ...(applyToGroup ? { apply_to_group: true } : {}),
      title: form.title.trim(),
      description: form.description.trim() || null,
      status: form.status,
      board_column_id: columnId || null,
      priority: form.priority,
      type: form.type,
      ...(form.many ? {} : { pull_request_id: kind === 'pr' ? Number(id) : null, issue_id: kind === 'issue' ? Number(id) : null }),
    }
    if (task) {
      update.mutate(payload, { onSuccess: () => { toast.success(t('task.saved')); onClose() }, onError })
    } else {
      create.mutate(
        { ...payload, checklist: newItems },
        {
          // I file scelti in creazione si caricano appena il task esiste.
          onSuccess: async (created) => {
            if (draftId) await completeStoredDraft(draftId, created.id).catch(() => undefined)
            // Con più progetti ogni copia riceve gli stessi allegati.
            const targets = created.group_tasks?.map((c) => c.id) ?? [created.id]
            for (const taskId of targets) {
              for (const file of pendingFiles) {
                try {
                  await attachments.upload.mutateAsync({ taskId, file })
                } catch (e) {
                  onError(e)
                }
              }
            }
            toast.success(targets.length > 1 ? t('owner.created', { count: targets.length }) : t('task.created'))
            onClose()
          },
          onError,
        },
      )
    }
  }

  const projectName = overview.data?.projects.find((p) => p.id === projectId)?.name ?? task?.project?.name ?? task?.area?.name
  const phone = useLayout() === 'phone'
  const titleRef = useRef<HTMLInputElement>(null)
  const [titleError, setTitleError] = useState(false)
  const focusTitle = () => {
    titleRef.current?.focus()
    titleRef.current?.select()
  }
  const submit = () => {
    if (!form.title.trim() && !(form.many && form.projectIds.length < 2) && (form.many || projectId || areaId)) {
      setTitleError(true)
      setTimeout(focusTitle, 0)
      return
    }
    save()
  }
  const prioSeg = (
    <div className={cn('prioseg', `p-${form.priority}`)}>
      <Segmented<TaskPriority>
        value={form.priority}
        onChange={(v) => set('priority', v)}
        options={(['low', 'medium', 'high'] as TaskPriority[]).map((p) => ({
          value: p,
          label: (
            <>
              <span className={cn('dot', PRIO_DOT[p])} />
              {t(`priorityLabel.${p}`)}
            </>
          ),
        }))}
      />
    </div>
  )

  const left = (
    <div className="col" style={{ gap: 16 }}>
      <div className="col" style={{ gap: 6 }}>
        <input
          ref={titleRef}
          className="field"
          style={{ fontSize: 21, fontWeight: 700, height: 50, ...(phone ? {} : { border: 0, background: 'transparent', padding: 0 }) }}
          value={form.title}
          onChange={(e) => {
            set('title', e.target.value)
            setTitleError(false)
          }}
          placeholder={t('task.titlePlaceholder')}
          aria-label={t('task.titleLabel')}
          autoFocus={!task}
        />
        {titleError ? (
          <button type="button" className="c-fail sm" style={{ appearance: 'none', border: 0, background: 'none', padding: 0, font: 'inherit', textAlign: 'left', cursor: 'text' }} onClick={focusTitle}>
            {t('task.needTitle')}
          </button>
        ) : null}
      </div>
      <Field id="task-desc" label={t('task.description')}>
        <DescriptionField id="task-desc" label={t('task.description')} value={form.description} placeholder={t('task.descriptionPlaceholder')} onChange={(v) => set('description', v)} />
      </Field>
      <div className="col" style={{ gap: 8 }}>
        <span className="label" style={{ margin: 0 }}>
          {t('task.checklist')} <span className="muted">{done}/{total}</span>
        </span>
        {total > 0 && (
          <div className="prog" style={{ flex: 'none' }}>
            <i style={{ width: `${pct}%` }} />
          </div>
        )}
        {partial && total > 0 && <Skeleton className="h-12" />}
        <ChecklistItems key={task ? 'saved' : newItems.join('\u0001')} task={task} items={items} onChangeNew={setNewItems} onError={onError} />
        <form onSubmit={addItem} className="row" style={{ gap: 8 }}>
          <Icon name="plus" className="muted" />
          <input className="field grow" value={item} onChange={(e) => setItem(e.target.value)} placeholder={t('task.newItemPlaceholder')} aria-label={t('task.newItem')} />
        </form>
      </div>
      {form.many && (
        <div className="banner" style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          <b>{t('owner.willCreate', { count: form.projectIds.length })}</b>
          <span className="sm" style={{ fontWeight: 500 }}>{t('owner.willCreateBody')}</span>
        </div>
      )}
      {task?.group_tasks && task.group && <GroupPanel task={task} />}
      {partial ? <Skeleton className="h-16" /> : <TaskAttachments task={task} pending={pendingFiles} onPendingChange={setPendingFiles} />}
      {task && (task.activities?.length ?? 0) > 0 && (
        <div className="col" style={{ gap: 10, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
          <button type="button" aria-expanded={activityOpen} className="row b t2 sm" style={{ appearance: 'none', border: 0, background: 'none', font: 'inherit', cursor: 'pointer', padding: 0, width: 'fit-content', gap: 6 }} onClick={() => setActivityOpen((o) => !o)}>
            <Icon name={activityOpen ? 'down' : 'right'} size="s" />
            {t('task.activity')} <span className="muted">{task.activities!.length}</span>
          </button>
          {activityOpen &&
            task.activities!.map((a) => (
              <div key={a.id} className="row" style={{ alignItems: 'flex-start' }}>
                <span className="dot d-acc" style={{ marginTop: 7 }} />
                <span className="sm">
                  <b>{a.text}</b> <span className="muted">· {when(a.created_at)}</span>
                </span>
              </div>
            ))}
        </div>
      )}
    </div>
  )

  const right = (
    <div className="col" style={{ gap: 14 }}>
      <div className="col" style={{ gap: 6 }}>
        <span className="label" style={{ margin: 0 }}>{t('owner.label')}</span>
        {!task && (
          <Segmented<'one' | 'many'>
            value={form.many ? 'many' : 'one'}
            onChange={(v) => set('many', v === 'many')}
            options={[{ value: 'one', label: t('owner.one') }, { value: 'many', label: t('owner.many') }]}
          />
        )}
        {form.many ? (
          <ProjectPicker selected={form.projectIds} onChange={(ids) => set('projectIds', ids)} projects={overview.data?.projects ?? []} groups={groups.data ?? []} />
        ) : (
          <OwnerSelect value={owner} label={t('owner.label')} placeholder={t('owner.choose')} onChange={(v) => setForm((f) => ({ ...f, owner: v, link: '' }))} />
        )}
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="label" style={{ margin: 0 }}>{t('task.status')}</span>
        <div className="row wrap" style={{ gap: 6 }}>
          {columns.map((c) => (
            <button
              key={c.id}
              type="button"
              className={cn('chip', columnId === c.id && 'on')}
              onClick={() => setForm((f) => ({ ...f, column: c.id, status: c.category }))}
            >
              <span className={cn('dot', c.color ? `d-${c.color}` : COL_DOT[c.category])} />
              {c.name}
            </button>
          ))}
        </div>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="label" style={{ margin: 0 }}>{t('task.priority')}</span>
        {prioSeg}
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="label" style={{ margin: 0 }}>{t('task.type')}</span>
        <Segmented<TaskType> value={form.type} onChange={(v) => set('type', v)} options={TASK_TYPES.map((k) => ({ value: k, label: t(`typeLabel.${k}`) }))} />
      </div>
      {projectId !== null && (
        <div className="col" style={{ gap: 6 }}>
          <span className="label" style={{ margin: 0 }}>{t('task.link')}</span>
          <SelectMenu<string> value={form.link} label={t('task.link')} onChange={(v) => set('link', v)} options={linkOptions} />
        </div>
      )}
      {areaId !== null && <p className="muted sm" style={{ margin: 0 }}>{t('owner.noLinks')}</p>}
      {askApply && task?.group && (
        <div className="banner" style={{ background: 'var(--warn-bg)', color: 'var(--warn-fg)', flexDirection: 'column', alignItems: 'flex-start' }}>
          <b>{t('owner.applyTitle')}</b>
          <span className="sm" style={{ fontWeight: 500 }}>{t('owner.applyBody', { count: task.group.total - 1 })}</span>
          <div className="row wrap" style={{ gap: 8 }}>
            <Button size="sm" variant="primary" onClick={() => { setAskApply(false); save(true) }}>{t('owner.applyAll')}</Button>
            <Button size="sm" onClick={() => { setAskApply(false); save(false) }}>{t('owner.applyOne')}</Button>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <>
      <div className="row modal-head">
        <div className="col grow" style={{ minWidth: 0 }}>
          <Dialog.Title className="lg ellipsis">
            {task
              ? t('task.crumb', { project: projectName, status: columns.find((c) => c.id === task.board_column_id)?.name ?? t(`statusLabel.${task.status}`), date: new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' }).format(new Date(task.created_at)) })
              : t('task.new')}
          </Dialog.Title>
          <Dialog.Description className="sr-only">{task ? t('task.detail') : t('task.new')}</Dialog.Description>
        </div>
        {task && (
          <button
            type="button"
            className="ibtn q"
            aria-label={t('task.copyLink')}
            title={t('task.copyLink')}
            onClick={async () => {
              await navigator.clipboard.writeText(`${window.location.origin}/board?task=${task.id}`)
              toast.success(t('task.linkCopied'))
            }}
          >
            <Icon name="link" />
          </button>
        )}
        <Dialog.Close className="ibtn q" aria-label={t('task.close')} title={t('task.close')}>
          <Icon name="x" />
        </Dialog.Close>
      </div>

      <div className="scroll" style={{ flex: 1, minHeight: 0 }}>
        {phone ? (
          <div className="col" style={{ gap: 18, padding: '6px 20px 16px' }}>
            {left}
            {right}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.6fr) minmax(260px,1fr)', minHeight: 0 }}>
            <div style={{ padding: '8px 24px 22px' }}>{left}</div>
            <div style={{ padding: '16px 22px 22px', borderLeft: '1px solid var(--line)' }}>{right}</div>
          </div>
        )}
      </div>

      <div className="row wrap modal-foot" style={{ justifyContent: 'flex-end', ...(phone ? { padding: '12px 16px calc(14px + env(safe-area-inset-bottom,0px))' } : {}) }}>
        {!task && voiceInApp && (
          <Button
            className="mr-auto"
            style={{ marginRight: 'auto' }}
            onClick={() => {
              onClose()
              openVoice(projectId)
            }}
          >
            <Icon name="mic" size="s" />
            {t('task.dictate')}
          </Button>
        )}
        {task && <Button variant="dangerSoft" style={{ marginRight: 'auto' }} onClick={() => setConfirmDelete(true)}>{t('task.delete')}</Button>}
        <Dialog.Close asChild><Button size="lg">{t('task.cancel')}</Button></Dialog.Close>
        <Button size="lg" variant="primary" onClick={submit} disabled={partial || create.isPending || update.isPending || attachments.upload.isPending}>
          {task ? t('task.save') : form.many ? t('owner.createMany', { count: form.projectIds.length }) : t('task.create')}
        </Button>
      </div>

      {task && (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={t('task.deleteConfirm')}
          body={t('task.deleteBody')}
          confirmLabel={t('task.delete')}
          confirmVariant="danger"
          pending={remove.isPending}
          onConfirm={() => remove.mutate(task.id, { onSuccess: () => { toast.success(t('task.deleted')); setConfirmDelete(false); onClose() }, onError })}
        />
      )}
    </>
  )
}

/** Scelta di più progetti: scorciatoie (tutti, per tag) e caselle. */
function ProjectPicker({ selected, onChange, projects, groups }: { selected: number[]; onChange: (ids: number[]) => void; projects: ProjectSummary[]; groups: GroupSummary[] }) {
  const { t } = useTranslation()
  const all = projects.map((p) => p.id)
  const same = (ids: number[]) => ids.length === selected.length && ids.every((id) => selected.includes(id))
  const quick = ([[t('owner.allProjects'), all], ...groups.map((g) => [g.name, projects.filter((p) => p.groups.some((pg) => pg.id === g.id)).map((p) => p.id)])] as [string, number[]][]).filter(([, ids]) => ids.length > 0)
  return (
    <div className="card gi" style={{ padding: 6 }}>
      <div className="row wrap" style={{ gap: 6, padding: '4px 4px 8px', borderBottom: '1px solid var(--line)' }}>
        {quick.map(([label, ids]) => (
          <button key={label} type="button" className={cn('chip', same(ids) && 'on')} style={{ height: 28 }} onClick={() => onChange(ids)}>
            {label}
          </button>
        ))}
      </div>
      <div className="scroll" style={{ maxHeight: 260 }}>
        {projects.map((p) => {
          const on = selected.includes(p.id)
          return (
            <button key={p.id} type="button" className="item tight" style={{ minHeight: 46 }} onClick={() => onChange(on ? selected.filter((id) => id !== p.id) : [...selected, p.id])}>
              <Check on={on} label={p.name} onChange={() => onChange(on ? selected.filter((id) => id !== p.id) : [...selected, p.id])} />
              <ProjectTile name={p.name} color={projectColor(p)} logo={p.logo_url} size={26} radius={8} />
              <span className="grow ellipsis">{p.name}</span>
              <span className="muted xs">{p.groups[0]?.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Riquadro del gruppo: stesso task negli altri progetti, con avanzamento. */
function GroupPanel({ task }: { task: Task }) {
  const { t } = useTranslation()
  const openTask = useTaskDialog((s) => s.openTask)
  const group = task.group!
  const copies = task.group_tasks ?? []
  return (
    <section className="card col" style={{ padding: 14, gap: 10 }}>
      <div className="row" style={{ gap: 10 }}>
        <span className="badge b-acc" style={{ width: 32, height: 32, padding: 0, justifyContent: 'center', borderRadius: 9 }}>
          <Icon name="layers" />
        </span>
        <div className="col grow">
          <b>{t('owner.groupTitle', { count: group.total })}</b>
          <span className="muted sm">{t('owner.groupSummary', { done: group.done, other: group.total - group.done })}</span>
        </div>
        <span className="mono b">{group.done}/{group.total}</span>
      </div>
      <div className="prog" style={{ flex: 'none' }}>
        <i style={{ width: `${Math.round((group.done / group.total) * 100)}%`, background: 'var(--ok)' }} />
      </div>
      {copies.map((c) => (
        <button key={c.id} type="button" className={cn('item tight', c.id === task.id && 'sel')} style={{ borderRadius: 10 }} onClick={() => c.id !== task.id && openTask(c.id)}>
          {c.project && <ProjectTile name={c.project.name} color={c.project.color ?? undefined} logo={c.project.logo_url} size={26} radius={8} />}
          <span className="grow ellipsis b">
            {c.project?.name}
            {c.id === task.id && <span className="muted" style={{ fontWeight: 500 }}> · {t('owner.thisOne')}</span>}
          </span>
          <ColumnBadge name={c.column ?? t(`statusLabel.${c.status}`)} color={c.column_color} category={c.status} />
        </button>
      ))}
    </section>
  )
}

/** Finestra Dettaglio/Nuovo task: modale di vetro al centro, foglio dal basso sul telefono. */
export function TaskDialog() {
  const { open, taskId, prefill, close } = useTaskDialog()
  const task = useTask(open ? taskId : null)
  const phone = useLayout() === 'phone'
  const container = useOverlayContainer()
  const { t } = useTranslation()
  // Task che non si riesce a leggere: si avvisa e si chiude, invece di mostrare il modulo di un task nuovo.
  const failed = open && taskId !== null && task.isError && !task.data
  const error = task.error

  useEffect(() => {
    if (!failed) return
    toast.error(errorMessage(error, t('common.genericError')), { id: 'task-load' })
    close()
  }, [failed, error, close, t])

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && close()}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="scrim" style={phone ? { padding: 0, alignItems: 'flex-end' } : undefined}>
          <Dialog.Content
            aria-describedby={undefined}
            // Un task esistente si apre senza il focus sul primo bottone: va sulla finestra.
            onOpenAutoFocus={(e) => {
              if (taskId === null) return
              e.preventDefault()
              ;(e.target as HTMLElement).focus()
            }}
            className={cn(phone ? 'bsheet slide-u' : 'modal pop col')}
            style={phone ? { position: 'relative', width: '100%', maxHeight: '94%' } : { width: 'min(940px,100%)', maxHeight: 'calc(100% - 40px)' }}
          >
            {phone && <div className="grab" />}
            {taskId !== null && task.isPending ? (
              <div className="col" style={{ gap: 16, padding: 24 }}>
                <Dialog.Title className="sr-only">…</Dialog.Title>
                <Skeleton className="h-12" />
                <Skeleton className="h-40" />
              </div>
            ) : (
              <TaskForm key={`${taskId ?? 'new'}-${task.data?.id ?? ''}`} task={taskId !== null ? task.data : undefined} partial={taskId !== null && task.isPlaceholderData} prefill={prefill} onClose={close} />
            )}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
