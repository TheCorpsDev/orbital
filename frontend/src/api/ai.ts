import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { AiSettings, StoredTaskDraft, TaskDraftResult } from '@/types/api'

export const aiSettingsKey = ['ai-settings'] as const

/** Impostazioni AI dell'utente (Impostazioni › Intelligenza artificiale). */
export function useAiSettings() {
  return useQuery({ queryKey: aiSettingsKey, queryFn: () => unwrap<AiSettings>(api.get('/ai/settings')) })
}

/** Cambia le preferenze dell'assistente vocale. */
export function useUpdateAiSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (changes: Partial<{ voice_enabled: boolean; voice_in_app: boolean; voice_in_telegram: boolean; voice_language: 'it' | 'en' }>) =>
      unwrap<AiSettings>(api.patch('/ai/settings', changes)),
    onSuccess: (settings) => qc.setQueryData(aiSettingsKey, settings),
  })
}

/** Chiave Groq: verifica e salvataggio (cifrata sul server), rimozione. */
export function useGroqKey() {
  const qc = useQueryClient()
  const set = (settings: AiSettings) => qc.setQueryData(aiSettingsKey, settings)
  return {
    save: useMutation({ mutationFn: (key: string) => unwrap<AiSettings>(api.put('/ai/groq-key', { key })), onSuccess: set }),
    remove: useMutation({ mutationFn: () => unwrap<AiSettings>(api.delete('/ai/groq-key')), onSuccess: set }),
  }
}

/** Bozza di task da testo dettato o da una registrazione (nulla viene salvato). */
export function useDraftTask() {
  return {
    fromText: useMutation({ mutationFn: (text: string) => unwrap<TaskDraftResult>(api.post('/ai/task-drafts', { text })) }),
    fromAudio: useMutation({
      mutationFn: ({ audio, hint }: { audio: Blob; hint?: string }) => {
        const body = new FormData()
        if (hint) body.append('hint', hint)
        const ext = audio.type.includes('ogg') ? 'ogg' : audio.type.includes('mp4') ? 'm4a' : 'webm'
        body.append('audio', audio, `dettato.${ext}`)
        return unwrap<TaskDraftResult>(api.post('/ai/task-drafts/audio', body))
      },
    }),
  }
}

/** Bozza dettata su Telegram, aperta con ?bozza=ID. */
export function useStoredDraft(id: string | null) {
  return useQuery({
    queryKey: ['task-draft', id],
    queryFn: () => unwrap<StoredTaskDraft>(api.get(`/ai/task-drafts/${id}`)),
    enabled: id !== null,
    retry: false,
  })
}

/** Segna la bozza come creata (aggiorna anche il messaggio su Telegram). */
export function completeStoredDraft(id: string, taskId: number) {
  return api.post(`/ai/task-drafts/${id}/complete`, { task_id: taskId })
}

/** L'assistente vocale è utilizzabile nell'app (acceso e attivo per l'app)? */
export function useVoiceInApp(): boolean {
  const settings = useAiSettings()
  return !!settings.data?.voice.enabled && !!settings.data?.voice.in_app
}
