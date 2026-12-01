import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useDojoApi } from '../../api/DojoApiContext'
import type { EmotionalStateItemInput } from '../../api/client'

export function useEmotionalStates(enabled = true) {
  const api = useDojoApi()
  return useQuery({ queryKey: ['emotionalStates'], queryFn: () => api.listEmotionalStates(), enabled })
}

/** Every change refreshes the list, so the backtest log's pickers stay current. */
export function useEmotionalStateMutations() {
  const api = useDojoApi()
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['emotionalStates'] })

  return {
    create: useMutation({
      mutationFn: (input: EmotionalStateItemInput) => api.createEmotionalState(input),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: number; input: EmotionalStateItemInput }) =>
        api.updateEmotionalState(id, input),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: number) => api.deleteEmotionalState(id),
      onSuccess: refresh,
    }),
  }
}
