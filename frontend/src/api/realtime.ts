import { useQuery } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { RealtimeConfig } from '@/types/api'

/** Parametri del tempo reale: cambiano solo con un nuovo deploy, si leggono una volta per sessione. */
export function useRealtimeConfig(enabled: boolean) {
  return useQuery({
    queryKey: ['realtime-config'],
    enabled,
    staleTime: Infinity,
    queryFn: () => unwrap<RealtimeConfig>(api.get('/realtime')),
  })
}

/** Firma l'iscrizione al canale privato con il token Bearer dell'API (risposta nel formato Pusher, senza busta). */
export async function authorizeChannel(socketId: string, channelName: string): Promise<{ auth: string }> {
  const response = await api.post<{ auth: string }>('/broadcasting/auth', { socket_id: socketId, channel_name: channelName })
  return response.data
}
