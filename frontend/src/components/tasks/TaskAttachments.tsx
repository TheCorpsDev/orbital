import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { errorMessage } from '@/api/client'
import { useAttachments } from '@/api/tasks'
import { Icon } from '@/components/ui/Icon'
import { fileSize } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Task } from '@/types/api'

/** Stesse regole del server (Attachments::EXTENSIONS, 20 MB, 20 file per task). */
const EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'pdf', 'txt', 'md', 'csv', 'json', 'log', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'zip']
const MAX_BYTES = 20 * 1024 * 1024
const MAX_FILES = 20

/** Tiene solo i file ammessi e avvisa per gli altri. */
function acceptedFiles(files: File[], t: (key: string, opts?: Record<string, unknown>) => string): File[] {
  return files.filter((file) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!EXTENSIONS.includes(ext)) {
      toast.error(t('task.fileType', { name: file.name }))
      return false
    }
    if (file.size > MAX_BYTES) {
      toast.error(t('task.fileTooBig', { name: file.name }))
      return false
    }
    return true
  })
}

/** Estensione per i file incollati senza nome utile (gli screenshot arrivano come «image.png»). */
const PASTED_EXTENSIONS: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/heic': 'heic' }

/** Dà un nome univoco ai file incollati, così più incolla di fila non si sovrappongono. */
function namePasted(file: File, index: number, now = new Date()): File {
  const ext = PASTED_EXTENSIONS[file.type]
  if (!ext || !/^image\.[a-z]+$/i.test(file.name)) return file
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  return new File([file], `incollata-${stamp}${index > 0 ? `-${index + 1}` : ''}.${ext}`, { type: file.type, lastModified: file.lastModified })
}

interface TaskAttachmentsProps {
  /** Task esistente: i file si caricano subito. Assente in creazione. */
  task?: Task
  /** In creazione: file in attesa, caricati dopo aver creato il task. */
  pending: File[]
  onPendingChange: (files: File[]) => void
}

/** Allegati del task: miniature per le foto, righe per gli altri file, aggiunta con bottone o trascinando. */
export function TaskAttachments({ task, pending, onPendingChange }: TaskAttachmentsProps) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [uploading, setUploading] = useState(0)
  const { upload, remove } = useAttachments()
  const saved = task?.attachments ?? []
  const count = saved.length + pending.length

  const add = async (list: FileList | File[]) => {
    let files = acceptedFiles(Array.from(list), t)
    if (count + files.length > MAX_FILES) {
      toast.error(t('task.filesLimit'))
      files = files.slice(0, Math.max(0, MAX_FILES - count))
    }
    if (files.length === 0) return
    if (!task) return onPendingChange([...pending, ...files])

    setUploading(files.length)
    for (const file of files) {
      try {
        await upload.mutateAsync({ taskId: task.id, file })
      } catch (e) {
        toast.error(errorMessage(e, t('common.genericError')))
      }
      setUploading((n) => n - 1)
    }
  }

  // Incolla (Ctrl/⌘+V) screenshot e file copiati mentre il task è aperto. Il testo incollato nei campi
  // non viene toccato: si interviene solo se negli appunti ci sono file.
  const addRef = useRef(add)
  useEffect(() => {
    addRef.current = add
  })
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? [])
      if (files.length === 0) return
      e.preventDefault()
      void addRef.current(files.map((file, i) => namePasted(file, i)))
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [])

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    if (e.dataTransfer.files.length) void add(e.dataTransfer.files)
  }

  const images = saved.filter((a) => a.is_image)
  const files = saved.filter((a) => !a.is_image)
  const removeButton = 'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted opacity-60 hover:opacity-100'

  return (
    <div
      className="flex flex-col gap-2"
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false)
      }}
      onDrop={onDrop}
    >
      <span className="text-[13px] font-bold text-text2">
        {t('task.attachments')} <span className="text-muted">{count}</span>
      </span>

      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((a) => (
            <div key={a.id} className="group relative size-24 overflow-hidden rounded-[10px] border border-line bg-inset">
              <a href={a.url} target="_blank" rel="noreferrer" aria-label={t('task.openFile', { name: a.name })} className="block size-full">
                <img src={a.url} alt={a.name} loading="lazy" className="size-full object-cover" />
              </a>
              <button
                type="button"
                aria-label={t('task.removeFile', { name: a.name })}
                onClick={() => remove.mutate({ taskId: task!.id, id: a.id }, { onError: (e) => toast.error(errorMessage(e, t('common.genericError'))) })}
                className="absolute top-1 right-1 flex size-7 cursor-pointer items-center justify-center rounded-full border-0 bg-surface/90 text-text2 opacity-0 shadow-modal group-hover:opacity-100 focus-visible:opacity-100"
              >
                <Icon name="chiudi" size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {files.map((a) => (
        <div key={a.id} className="flex items-center gap-2.5 rounded-[10px] border border-line px-3 py-1.5">
          <Icon name="file" size={18} className="shrink-0 text-muted" />
          <a href={a.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm font-semibold text-text no-underline hover:underline">
            {a.name}
          </a>
          <span className="shrink-0 text-xs text-muted">{fileSize(a.size)}</span>
          <button type="button" aria-label={t('task.removeFile', { name: a.name })} onClick={() => remove.mutate({ taskId: task!.id, id: a.id })} className={removeButton}>
            <Icon name="chiudi" size={14} />
          </button>
        </div>
      ))}

      {pending.map((file, i) => (
        <div key={`${file.name}-${i}`} className="flex items-center gap-2.5 rounded-[10px] border border-line px-3 py-1.5">
          <Icon name={file.type.startsWith('image/') ? 'allegato' : 'file'} size={18} className="shrink-0 text-muted" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{file.name}</span>
          <span className="shrink-0 text-xs text-muted">{fileSize(file.size)}</span>
          <button type="button" aria-label={t('task.removeFile', { name: file.name })} onClick={() => onPendingChange(pending.filter((_, j) => j !== i))} className={removeButton}>
            <Icon name="chiudi" size={14} />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={uploading > 0}
        className={cn(
          'flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-dashed px-3 text-left text-sm disabled:cursor-progress',
          over ? 'border-accent bg-accent-soft text-accent-text' : 'border-strong bg-transparent text-muted',
        )}
      >
        <Icon name="allegato" size={16} />
        {uploading > 0 ? t('task.uploading', { count: uploading }) : over ? t('task.dropFiles') : t('task.addFiles')}
      </button>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={EXTENSIONS.map((e) => `.${e}`).join(',')}
        onChange={(e) => {
          if (e.target.files) void add(e.target.files)
          e.target.value = ''
        }}
      />
    </div>
  )
}
