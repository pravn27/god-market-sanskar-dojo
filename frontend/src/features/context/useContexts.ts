import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useDojoApi } from '../../api/DojoApiContext'
import type { ContextItemInput } from '../../api/client'

export function useContexts(enabled = true) {
  const api = useDojoApi()
  return useQuery({ queryKey: ['contexts'], queryFn: () => api.listContexts(), enabled })
}

/** Every change refreshes the list, so the backtest log's dropdown stays current. */
export function useContextMutations() {
  const api = useDojoApi()
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['contexts'] })

  return {
    create: useMutation({
      mutationFn: (input: ContextItemInput) => api.createContext(input),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: number; input: ContextItemInput }) => api.updateContext(id, input),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: number) => api.deleteContext(id),
      onSuccess: refresh,
    }),
  }
}
