import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { AgentTokens, CreatedAgentToken } from '@/types/api'

export const agentTokensKey = ['agent-tokens'] as const

/** Indirizzo del server MCP e chiavi degli agenti. */
export function useAgentTokens() {
  return useQuery({ queryKey: agentTokensKey, queryFn: () => unwrap<AgentTokens>(api.get('/agents/tokens')) })
}

/** Crea una chiave: la risposta contiene la chiave in chiaro, da mostrare una volta sola. */
export function useCreateAgentToken() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { name: string; can_manage_tasks: boolean }) => unwrap<CreatedAgentToken>(api.post('/agents/tokens', input)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: agentTokensKey }),
  })
}

/** Revoca una chiave: l'agente perde subito l'accesso. */
export function useRevokeAgentToken() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => unwrap<unknown>(api.delete(`/agents/tokens/${id}`)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: agentTokensKey }),
  })
}
