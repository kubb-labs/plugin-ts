import { create } from 'zustand'
import { getInventory } from '../../clients/store/getInventory'

export type GetInventoryData = Awaited<ReturnType<ReturnType<typeof getInventory>['unwrap']>>

/**
 * State and actions of the `GET /store/inventory` store.
 */
export type GetInventoryStore = {
  data: GetInventoryData | undefined
  error: unknown
  status: 'idle' | 'loading' | 'success' | 'error'
  run: (...args: Parameters<typeof getInventory>) => Promise<GetInventoryData | undefined>
  reset: () => void
}

/**
 * Zustand store for `GET /store/inventory`.
 * `run` calls the client and keeps the result in `data` or the failure in `error`.
 * Only the latest call writes the state, and `reset` drops calls still in flight. Each caller still gets its own result.
 */
export const useGetInventoryStore = create<GetInventoryStore>()((set) => {
  // Counts calls, so a call that finished after a newer one or after `reset` leaves the state alone.
  let latest = 0

  return {
    data: undefined,
    error: undefined,
    status: 'idle',
    run: async (...args) => {
      const id = ++latest
      set({ status: 'loading', error: undefined })
      try {
        const data = await getInventory(...args).unwrap()
        if (id === latest) set({ data, status: 'success' })
        return data
      } catch (error) {
        if (id === latest) set({ error, status: 'error' })
        return undefined
      }
    },
    reset: () => {
      latest++
      set({ data: undefined, error: undefined, status: 'idle' })
    },
  }
})
