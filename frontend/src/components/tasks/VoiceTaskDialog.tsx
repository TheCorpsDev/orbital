import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useAiSettings, useDraftTask } from '@/api/ai'
import { columnByCategory, columnsFor, useBoards } from '@/api/boards'
import { useOverview } from '@/api/projects'
import { useCreateTask } from '@/api/tasks'
import { ColumnBadge } from '@/components/tasks/ColumnDot'
import { PRIORITY_STYLE } from '@/components/tasks/taskStyles'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { ProjectTile } from '@/components/ui/ProjectTile'
import { AreaTile } from '@/components/tasks/AreaTile'
import { useDictation } from '@/hooks/useDictation'
import { useLayout } from '@/hooks/useLayout'
import { useOverlayContainer } from '@/components/layout/overlayContext'
import { projectColor } from '@/lib/projectColor'
import { cn } from '@/lib/utils'
import { useTaskDialog } from '@/stores/taskDialog'
import { useVoiceDialog } from '@/stores/voiceDialog'
import type { DraftFields, TaskDraftResult } from '@/types/api'
import { LinkedText } from './LinkedText'

type Phase = 'ascolto' | 'elaboro' | 'riepilogo' | 'limite'

/** mm:ss. */
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** La bozza sa dove creare il task: un progetto, un'area o più progetti. */
function hasTarget(d: DraftFields): boolean {
  return !!d.project_id || !!d.area_id || (d.project_ids?.length ?? 0) > 1
}

/** Finestra "Nuovo task a voce" (canvas: Desktop › Nuovo task a voce, Mobile › Task a voce). */
export function VoiceTaskDialog() {
  const { open, close } = useVoiceDialog()
  const phone = useLayout() === 'phone'
  const container = useOverlayContainer()

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && close()}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="scrim" style={phone ? { padding: 0, alignItems: 'flex-end' } : undefined}>
          <Dialog.Content
            aria-describedby={undefined}
            className={phone ? 'bsheet slide-u' : 'modal pop col'}
            style={phone ? { position: 'relative', width: '100%', maxHeight: '94%' } : { width: 'min(640px,100%)', maxHeight: 'calc(100% - 40px)' }}
          >
            {phone && <div className="grab" />}
            {open && <VoiceFlow onClose={close} />}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Contenuto: ascolto → compilazione → riepilogo (o testo nella descrizione se l'AI non c'è). */
function VoiceFlow({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const settings = useAiSettings()
  const startProject = useVoiceDialog((s) => s.projectId)
  const openNew = useTaskDialog((s) => s.openNew)
  const draftTask = useDraftTask()
  const create = useCreateTask()
  const hasKey = settings.data?.groq.configured ?? false
  const dictation = useDictation(settings.data?.voice.language ?? 'it', hasKey)
  const [phase, setPhase] = useState<Phase>('ascolto')
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<TaskDraftResult | null>(null)
  const { start, cancel, mode } = dictation
  const ready = settings.data !== undefined

  // In ascolto parte da solo: all'apertura, dopo "Ridetta" e se il browser passa alla registrazione.
  // La pulizia lo ferma (anche nel doppio montaggio di React in sviluppo, poi riparte).
  useEffect(() => {
    if (!ready || phase !== 'ascolto' || mode === 'none') return
    void start()
    return cancel
  }, [ready, phase, mode, start, cancel])

  const compile = async () => {
    const said = await dictation.stop()
    const text = typed.trim() || said?.text || ''
    const onError = (e: unknown) => {
      toast.error(errorMessage(e, t('common.genericError')))
      setPhase('ascolto')
    }
    const onDone = (r: TaskDraftResult) => {
      // Senza progetto, area o più progetti si usa il progetto della board da cui si è partiti.
      const empty = !r.draft.project_id && !r.draft.area_id && !(r.draft.project_ids?.length > 1)
      const draft = { ...r.draft, project_id: empty ? startProject : r.draft.project_id }
      setResult({ ...r, draft })
      setPhase(r.ai ? 'riepilogo' : 'limite')
    }

    // Con la chiave l'audio va a Whisper, che scrive giusti i nomi dei progetti; il testo del browser fa da riserva.
    if (said?.audio && hasKey && !typed.trim()) {
      setPhase('elaboro')
      draftTask.fromAudio.mutate({ audio: said.audio, hint: text }, { onSuccess: onDone, onError })
    } else if (text) {
      setPhase('elaboro')
      draftTask.fromText.mutate(text, { onSuccess: onDone, onError })
    }
  }

  const again = () => {
    setResult(null)
    setTyped('')
    setPhase('ascolto')
  }

  const toForm = (draft: DraftFields) => {
    onClose()
    openNew({
      project_id: draft.project_id ?? undefined,
      area_id: draft.area_id ?? undefined,
      project_ids: draft.project_ids?.length > 1 ? draft.project_ids : undefined,
      board_column_id: draft.board_column_id,
      priority: draft.priority,
      title: draft.title,
      description: draft.description,
      checklist: draft.checklist,
    })
  }

  const createTask = (draft: DraftFields) => {
    if (!hasTarget(draft)) return
    create.mutate(
      {
        ...(draft.project_ids?.length > 1 ? { project_ids: draft.project_ids } : draft.area_id ? { area_id: draft.area_id } : { project_id: draft.project_id }),
        board_column_id: draft.board_column_id,
        priority: draft.priority,
        title: draft.title,
        description: draft.description,
        checklist: draft.checklist,
      },
      {
        onSuccess: () => {
          toast.success(draft.project_ids?.length > 1 ? t('owner.created', { count: draft.project_ids.length }) : t('voice.created'))
          onClose()
        },
        onError: (e) => toast.error(errorMessage(e, t('common.genericError'))),
      },
    )
  }

  // Spazio ferma la dettatura (fuori dai campi di testo).
  useEffect(() => {
    if (phase !== 'ascolto' || !dictation.active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement)) {
        e.preventDefault()
        void compile()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const heading = phase === 'riepilogo' ? t('voice.summaryTitle') : t('voice.title')

  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-5 py-3.5 sm:px-6 sm:py-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-accent-soft text-accent-text">
          <Icon name="microfono" size={17} />
        </span>
        <Dialog.Title className="m-0 flex-1 text-[15px] font-extrabold">{heading}</Dialog.Title>
        <Dialog.Close aria-label={t('task.close')} className="flex size-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-transparent text-text2">
          <Icon name="chiudi" size={16} />
        </Dialog.Close>
      </div>

      {phase === 'ascolto' && (
        <Listening
          dictation={dictation}
          hasKey={hasKey}
          typed={typed}
          onTyped={setTyped}
          onDone={() => void compile()}
          onCancel={onClose}
        />
      )}

      {phase === 'elaboro' && (
        <div className="flex flex-col items-center gap-3.5 px-6 py-16 text-center">
          <span aria-hidden="true" className="motion-dictation size-11 animate-spin rounded-full border-4 border-accent-soft border-t-accent" />
          <span className="text-base font-extrabold">{t('voice.working')}</span>
          <span className="text-muted">{t('voice.workingHint')}</span>
        </div>
      )}

      {phase === 'riepilogo' && result && (
        <Summary result={result} busy={create.isPending} onAgain={again} onEdit={() => toForm(result.draft)} onCreate={() => createTask(result.draft)} />
      )}

      {phase === 'limite' && result && (
        <>
          <div className="flex flex-col gap-4 overflow-y-auto p-5 sm:p-6">
            <div className="flex gap-3 rounded-xl bg-warn-bg px-4 py-3.5 text-warn-fg">
              <Icon name="attenzione" size={20} className="shrink-0" />
              <span>
                <strong className="block">{result.reason === 'rate_limited' ? t('voice.reasonTitle_rate_limited') : t('voice.reasonTitle_other')}</strong>
                {t(`voice.reason_${result.reason ?? 'error'}`)}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-muted">{t('voice.description')}</span>
              <p className="m-0 rounded-xl bg-inset px-3.5 py-3 leading-relaxed"><LinkedText text={result.draft.description} /></p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-4 sm:px-6">
            <span className="flex-1" />
            <Button onClick={again}>{t('voice.retry')}</Button>
            <Button variant="primary" onClick={() => toForm(result.draft)}>{t('voice.continueForm')}</Button>
          </div>
        </>
      )}
    </>
  )
}

/** Fase di ascolto: microfono, barre, testo dal vivo; senza dettatura si scrive. */
function Listening({
  dictation,
  hasKey,
  typed,
  onTyped,
  onDone,
  onCancel,
}: {
  dictation: ReturnType<typeof useDictation>
  hasKey: boolean
  typed: string
  onTyped: (value: string) => void
  onDone: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const { mode, active, seconds, finalText, interim, error, pause, resume } = dictation
  const canType = mode === 'none' || error !== null
  const heard = (finalText || interim) !== ''
  // In pausa si può comunque compilare quello che è già stato detto o registrato.
  const ready = active || heard || mode === 'record' || (canType && typed.trim() !== '')
  const errorText = error === 'denied' ? t('voice.micDenied') : error === 'no-mic' ? t('voice.noMic') : error === 'service' ? t('voice.serviceDown') : error === 'unknown' ? t('voice.micUnknown') : null

  return (
    <>
      <div className="flex flex-col items-center gap-4 overflow-y-auto px-5 pt-6 pb-5 sm:px-8 sm:pt-9">
        {!canType && (
          <>
            <button
              type="button"
              onClick={active ? pause : resume}
              aria-label={active ? t('voice.stop') : t('voice.start')}
              className={cn(
                'motion-dictation flex size-20 cursor-pointer items-center justify-center rounded-full border-0 bg-accent text-white sm:size-24',
                active && 'animate-[orb-pulse_1.6s_ease-out_infinite]',
              )}
            >
              <Icon name="microfono" size={34} />
            </button>
            <div aria-hidden="true" className="flex h-7 items-center gap-1">
              {Array.from({ length: 14 }, (_, i) => (
                <span
                  key={i}
                  className={cn('motion-dictation h-7 w-1 rounded-full bg-accent', active ? 'animate-[orb-bar_1s_ease-in-out_infinite]' : 'scale-y-[0.3]')}
                  style={{ animationDelay: `${i * 0.07}s` }}
                />
              ))}
            </div>
            <span className="font-mono text-[13px] font-semibold text-muted">
              {active ? (mode === 'record' ? t('voice.recording', { time: clock(seconds) }) : t('voice.listening', { time: clock(seconds) })) : t('voice.paused')}
            </span>
          </>
        )}

        {mode === 'record' && !error && <p className="m-0 text-center text-[13px] text-muted">{t('voice.recordingHint')}</p>}
        {mode === 'none' && !error && <p className="m-0 text-center text-[13px] text-muted">{hasKey ? t('voice.unsupported') : t('voice.unsupportedNoKey')}</p>}
        {errorText && <p className="m-0 rounded-xl bg-warn-bg px-3.5 py-2.5 text-center text-[13px] font-semibold text-warn-fg">{errorText}</p>}
        {!active && !canType && <p className="m-0 text-center text-[13px] text-muted">{heard ? t('voice.tapToResume') : t('voice.tapToStart')}</p>}

        {mode === 'speech' && !canType && (
          <div aria-live="polite" className="min-h-[120px] w-full rounded-2xl bg-inset px-4 py-3.5 text-[17px] leading-relaxed">
            {finalText || interim ? (
              <>
                <span className="font-semibold">{finalText}</span>
                <span className="text-muted"> {interim}</span>
              </>
            ) : (
              <span className="text-muted">{t('voice.placeholder')}</span>
            )}
          </div>
        )}

        {canType && (
          <label className="flex w-full flex-col gap-1.5 text-[13px] font-bold text-text2">
            {t('voice.typeInstead')}
            <textarea
              value={typed}
              onChange={(e) => onTyped(e.target.value)}
              rows={4}
              autoFocus
              className="field-sizing-content max-h-[min(220px,30vh)] min-h-28 resize-none rounded-[10px] border border-strong bg-surface p-3 text-[15px] font-medium text-text"
            />
          </label>
        )}

        <p className="m-0 text-center text-[13px] text-muted">{t('voice.hint')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-4 sm:px-6">
        {active && (
          <span className="hidden text-xs text-muted sm:inline">
            <kbd className="rounded border border-strong px-1.5 py-px font-mono">Spazio</kbd> {t('voice.spaceToStop')}
          </span>
        )}
        <span className="flex-1" />
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
        <Button variant="primary" onClick={onDone} disabled={!ready}>{t('voice.done')}</Button>
      </div>
    </>
  )
}

/** Riepilogo della bozza compilata dall'AI. */
function Summary({ result, busy, onAgain, onEdit, onCreate }: { result: TaskDraftResult; busy: boolean; onAgain: () => void; onEdit: () => void; onCreate: () => void }) {
  const { t } = useTranslation()
  const d = result.draft
  const overview = useOverview()
  const boards = useBoards()
  const project = overview.data?.projects.find((p) => p.id === d.project_id)
  const area = boards.data?.areas.find((a) => a.area_id === d.area_id)
  const many = (d.project_ids ?? []).length > 1 ? (overview.data?.projects ?? []).filter((p) => d.project_ids.includes(p.id)) : []
  const columns = columnsFor(boards.data, many.length ? null : d.project_id, d.area_id)
  const column = columns.find((c) => c.id === d.board_column_id) ?? columnByCategory(columns, 'todo')

  const fact = 'flex min-w-0 flex-col gap-1.5 rounded-xl bg-inset p-3'

  return (
    <>
      <div className="flex flex-col gap-4 overflow-y-auto p-5 sm:gap-[18px] sm:p-6">
        <span className="flex w-fit items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent-text">
          <Icon name="scintilla" size={13} />
          {t('voice.rewritten')}
        </span>

        <details className="rounded-xl bg-inset">
          <summary className="cursor-pointer px-3.5 py-2.5 text-[13px] font-bold text-text2">{t('voice.youSaid')}</summary>
          <p className="m-0 px-3.5 pb-3 text-[13px] leading-relaxed text-muted italic">«{result.transcript}»</p>
        </details>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <div className={fact}>
            <span className="text-xs font-bold text-muted">{t('voice.project')}</span>
            <span className="flex min-w-0 items-center gap-2 font-extrabold">
              {many.length > 0 ? (
                <>
                  <Icon name="copie" size={18} className="shrink-0 text-accent-text" />
                  <span className="truncate" title={many.map((p) => p.name).join(', ')}>{t('owner.projectsCount', { count: many.length })}</span>
                </>
              ) : area ? (
                <>
                  <AreaTile color={area.color} size={22} radius={6} />
                  <span className="truncate">{area.name}</span>
                </>
              ) : project ? (
                <>
                  <ProjectTile name={project.name} color={projectColor(project)} logo={project.logo_url} size={22} radius={6} />
                  <span className="truncate">{project.name}</span>
                </>
              ) : (
                <span className="text-warn-fg">{t('voice.noProject')}</span>
              )}
            </span>
            {many.length > 0 && <span className="truncate text-xs text-muted">{many.map((p) => p.name).join(', ')}</span>}
          </div>
          <div className={fact}>
            <span className="text-xs font-bold text-muted">{t('voice.column')}</span>
            <span className="flex min-w-0 items-center gap-2 font-extrabold">
              {column ? <ColumnBadge name={column.name} color={column.color} category={column.category} /> : <span>—</span>}
            </span>
          </div>
          <div className={fact}>
            <span className="text-xs font-bold text-muted">{t('voice.priority')}</span>
            <span className={cn('w-fit rounded-md px-2.5 py-0.5 text-[13px] font-extrabold', PRIORITY_STYLE[d.priority])}>{t(`priorityLabel.${d.priority}`)}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-muted">{t('voice.titleLabel')}</span>
          <span className="text-xl leading-snug font-extrabold">{d.title}</span>
        </div>
        {d.description && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-muted">{t('voice.description')}</span>
            <p className="m-0 leading-relaxed text-text2"><LinkedText text={d.description} /></p>
          </div>
        )}
        {d.checklist.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-muted">{t('voice.checklist', { count: d.checklist.length })}</span>
            {d.checklist.map((item, i) => (
              <span key={i} className="flex min-h-10 items-center gap-2.5 rounded-[10px] bg-inset px-3 font-semibold">
                <span className="size-4 shrink-0 rounded border-2 border-strong" />
                {item}
              </span>
            ))}
          </div>
        )}
        <span className="flex items-center gap-2 text-[13px] text-muted">
          <Icon name="lucchetto" size={14} />
          {hasTarget(d) ? t('voice.nothingSaved') : t('voice.needProject')}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-4 sm:px-6">
        <Button variant="ghost" onClick={onAgain}>
          <Icon name="microfono" size={16} />
          {t('voice.again')}
        </Button>
        <span className="flex-1" />
        <Button onClick={onEdit}>
          <span className="sm:hidden">{t('voice.editShort')}</span>
          <span className="hidden sm:inline">{t('voice.edit')}</span>
        </Button>
        <Button variant="primary" onClick={onCreate} disabled={busy || !hasTarget(d)}>{many.length > 0 ? t('owner.createMany', { count: many.length }) : t('voice.create')}</Button>
      </div>
    </>
  )
}
