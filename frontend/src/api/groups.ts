import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { Group, GroupColor, LabelIconName } from '@/types/api'

export const groupsKey = ['groups'] as const

/** Insiemi in ordine di posizione. */
export function useGroups() {
  return useQuery({ queryKey: groupsKey, queryFn: () => unwrap<Group[]>(api.get('/groups')) })
}

export interface GroupInput {
  name: string
  color: GroupColor
  icon?: LabelIconName
  description?: string | null
}

function useInvalidate() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: groupsKey })
    void qc.invalidateQueries({ queryKey: ['repositories'] })
    void qc.invalidateQueries({ queryKey: ['managed-projects'] })
  }
}

export function useCreateGroup() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (input: GroupInput) => unwrap<Group>(api.post('/groups', input)),
    onSuccess: invalidate,
  })
}

export function useUpdateGroup() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<GroupInput> & { id: number }) =>
      unwrap<Group>(api.patch(`/groups/${id}`, input)),
    onSuccess: invalidate,
  })
}

export function useDeleteGroup() {
  const invalidate = useInvalidate()
  return useMutation({ mutationFn: (id: number) => api.delete(`/groups/${id}`), onSuccess: invalidate })
}

/** Salva il nuovo ordine aggiornando subito la cache (trascinamento fluido). */
export function useReorderGroups() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: number[]) => api.put('/groups/order', { group_ids: ids }),
    onMutate: (ids) => {
      const previous = qc.getQueryData<Group[]>(groupsKey)
      if (previous) {
        const byId = new Map(previous.map((g) => [g.id, g]))
        qc.setQueryData(groupsKey, ids.map((id, position) => ({ ...byId.get(id)!, position })))
      }
      return { previous }
    },
    onError: (_e, _ids, ctx) => ctx?.previous && qc.setQueryData(groupsKey, ctx.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: groupsKey }),
  })
}
