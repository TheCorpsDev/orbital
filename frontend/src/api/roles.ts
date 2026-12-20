import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { GroupColor, LabelIconName, RepositoryRole } from '@/types/api'

/** Dati modificabili di un ruolo. */
export interface RoleInput {
  name?: string
  color?: GroupColor
  icon?: LabelIconName
  description?: string | null
}

export const rolesKey = ['repository-roles'] as const

/** Ruoli dei repository (Codice, Deploy… o creati dall'utente). */
export function useRoles() {
  return useQuery({ queryKey: rolesKey, queryFn: () => unwrap<RepositoryRole[]>(api.get('/repository-roles')) })
}

/** Dopo ogni modifica ai ruoli si rileggono i dati che li mostrano. */
function useRefresh() {
  const qc = useQueryClient()
  return () => void qc.invalidateQueries()
}

export function useCreateRole() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (input: RoleInput & { name: string }) => unwrap<RepositoryRole>(api.post('/repository-roles', input)), onSuccess: refresh })
}

export function useUpdateRole() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, ...body }: RoleInput & { id: number; is_main?: boolean }) => unwrap<RepositoryRole>(api.patch(`/repository-roles/${id}`, body)),
    onSuccess: refresh,
  })
}

export function useDeleteRole() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, moveTo }: { id: number; moveTo?: number }) => unwrap<unknown>(api.delete(`/repository-roles/${id}`, { data: { move_to: moveTo } })),
    onSuccess: refresh,
  })
}

/** Salva il nuovo ordine dei ruoli aggiornando subito la cache (trascinamento fluido). */
export function useReorderRoles() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) => api.put('/repository-roles/order', { role_ids: ids }),
    onMutate: (ids) => {
      const previous = qc.getQueryData<RepositoryRole[]>(rolesKey)
      if (previous) {
        const byId = new Map(previous.map((r) => [r.id, r]))
        qc.setQueryData(rolesKey, ids.map((id) => byId.get(id)!))
      }
      return { previous }
    },
    onError: (_e, _ids, context) => {
      if (context?.previous) qc.setQueryData(rolesKey, context.previous)
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: rolesKey }),
  })
}
