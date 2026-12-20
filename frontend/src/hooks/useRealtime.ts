import { useEffect } from 'react'
import Pusher from 'pusher-js'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '@/api/client'
import { authorizeChannel, useRealtimeConfig } from '@/api/realtime'
import { useAuth } from '@/stores/auth'
import type { RealtimeConfig, RealtimeTopic } from '@/types/api'

/** Query da ricaricare per ciascun argomento (stessi gruppi delle mutazioni di task, board e progetti). */
const TOPIC_QUERIES: Record<RealtimeTopic, string[]> = {
  tasks: ['tasks', 'task', 'overview', 'project', 'issues', 'pull-requests'],
  boards: ['boards', 'tasks', 'task'],
  // Panoramica, elenco e dettaglio dei progetti, insiemi e repository (board e task arrivano con i loro argomenti).
  projects: ['overview', 'managed-projects', 'project', 'project-info', 'groups', 'repositories'],
  // Stato dei servizi di Uptime Kuma e avvisi «Servizio giù».
  uptime: ['uptime-kuma', 'uptime-monitors', 'notifications'],
}

const ALL_TOPICS = Object.keys(TOPIC_QUERIES) as RealtimeTopic[]

/** Gli avvisi che arrivano a raffica (un agente che sposta più task) si raccolgono in un solo ricaricamento. */
const BATCH_MS = 150

/** Invalida le query degli argomenti indicati, ognuna una volta sola. */
function invalidate(qc: QueryClient, topics: Iterable<RealtimeTopic>) {
  const keys = new Set<string>()
  for (const topic of topics) TOPIC_QUERIES[topic]?.forEach((key) => keys.add(key))
  keys.forEach((key) => void qc.invalidateQueries({ queryKey: [key] }))
}

/** Apre il WebSocket verso Reverb sullo stesso dominio dell'app (in sviluppo lo inoltra Vite). */
function connect(config: RealtimeConfig & { key: string }) {
  const secure = window.location.protocol === 'https:'
  const port = Number(window.location.port) || (secure ? 443 : 80)
  return new Pusher(config.key, {
    cluster: '',
    wsHost: window.location.hostname,
    wsPort: port,
    wssPort: port,
    wsPath: config.path,
    forceTLS: secure,
    enabledTransports: ['ws', 'wss'],
    disableStats: true,
    channelAuthorization: {
      customHandler: ({ socketId, channelName }, callback) => {
        authorizeChannel(socketId, channelName).then(
          (data) => callback(null, data),
          (error: unknown) => callback(error instanceof Error ? error : new Error(String(error)), null),
        )
      },
    },
  })
}

/**
 * Tiene la board e le altre schermate allineate in tempo reale: quando un agente MCP, Telegram o un
 * altro dispositivo modificano task o board, il server avvisa e qui si ricaricano solo i dati toccati.
 * Le richieste di questo dispositivo portano X-Socket-ID, così non riceve l'eco delle proprie modifiche.
 * Senza Reverb configurato non fa nulla: restano l'aggiornamento al ritorno sulla scheda e il refresh.
 */
export function useRealtime() {
  const qc = useQueryClient()
  const token = useAuth((state) => state.token)
  const { data: config } = useRealtimeConfig(token !== null)

  useEffect(() => {
    if (!token || !config?.enabled || !config.key) return

    const pusher = connect({ ...config, key: config.key })
    const pending = new Set<RealtimeTopic>()
    let timer: ReturnType<typeof setTimeout> | undefined
    let wasConnected = false

    const flush = () => {
      timer = undefined
      invalidate(qc, pending)
      pending.clear()
    }

    const socketHeader = api.interceptors.request.use((request) => {
      const socketId = pusher.connection.socket_id
      if (socketId) request.headers['X-Socket-ID'] = socketId
      return request
    })

    pusher.subscribe(config.channel).bind(config.event, (data: { topics?: RealtimeTopic[] }) => {
      for (const topic of data.topics ?? ALL_TOPICS) pending.add(topic)
      timer ??= setTimeout(flush, BATCH_MS)
    })

    // Dopo una disconnessione (rete assente, server riavviato) gli avvisi persi non tornano: si ricarica tutto.
    pusher.connection.bind('connected', () => {
      if (wasConnected) invalidate(qc, ALL_TOPICS)
      wasConnected = true
    })

    return () => {
      clearTimeout(timer)
      api.interceptors.request.eject(socketHeader)
      pusher.disconnect()
    }
  }, [qc, token, config])
}
