import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { UptimeKuma, UptimeMonitor } from '@/types/api'

export const uptimeKumaKey = ['uptime-kuma'] as const
export const uptimeMonitorsKey = ['uptime-monitors'] as const

/** Ogni quanto ricaricare lo stato dei servizi se il tempo reale non è attivo (la lettura minima è ogni minuto). */
const MONITORS_REFRESH_MS = 60_000

/** Collegamento con Uptime Kuma (Impostazioni › Uptime Kuma). */
export function useUptimeKuma() {
  return useQuery({ queryKey: uptimeKumaKey, queryFn: () => unwrap<UptimeKuma>(api.get('/uptime-kuma')) })
}

/** Monitor di Uptime Kuma, tutti (Panoramica, Impostazioni) o di un progetto; dal più grave. */
export function useUptimeMonitors(projectId?: number) {
  return useQuery({
    queryKey: projectId ? [...uptimeMonitorsKey, projectId] : uptimeMonitorsKey,
    queryFn: () => unwrap<UptimeMonitor[]>(api.get('/uptime-monitors', { params: projectId ? { project_id: projectId } : undefined })),
    refetchInterval: MONITORS_REFRESH_MS,
  })
}

/** Collegamento, scollegamento e lettura immediata («Prova ora»). */
export function useUptimeKumaActions() {
  const qc = useQueryClient()
  const refresh = (status: UptimeKuma) => {
    qc.setQueryData(uptimeKumaKey, status)
    void qc.invalidateQueries({ queryKey: uptimeMonitorsKey })
  }
  return {
    save: useMutation({
      mutationFn: (body: { url: string; api_key?: string; interval_minutes: number }) => unwrap<UptimeKuma>(api.put('/uptime-kuma', body)),
      onSuccess: refresh,
    }),
    disconnect: useMutation({ mutationFn: () => unwrap<UptimeKuma>(api.delete('/uptime-kuma')), onSuccess: refresh }),
    check: useMutation({
      mutationFn: async () => {
        const response = await api.post<{ message: string; data: UptimeKuma }>('/uptime-kuma/check')
        return { message: response.data.message, status: response.data.data }
      },
      onSuccess: ({ status }) => refresh(status),
    }),
  }
}

/** Collega un monitor a un progetto (o lo scollega con null). */
export function useLinkUptimeMonitor() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, projectId }: { id: number; projectId: number | null }) => unwrap<UptimeMonitor | null>(api.patch(`/uptime-monitors/${id}`, { project_id: projectId })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: uptimeMonitorsKey })
      void qc.invalidateQueries({ queryKey: uptimeKumaKey })
    },
  })
}
