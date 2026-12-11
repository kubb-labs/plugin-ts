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
 * `run` calls the client, keeps the last result in `data` and the last failure in `error`.
 */
export const useGetInventoryStore = create<GetInventoryStore>()((set) => ({
  data: undefined,
  error: undefined,
  status: 'idle',
  run: async (...args) => {
    set({ status: 'loading', error: undefined })
    try {
      const data = await getInventory(...args).unwrap()
      set({ data, status: 'success' })
      return data
    } catch (error) {
      set({ error, status: 'error' })
      return undefined
    }
  },
  reset: () => set({ data: undefined, error: undefined, status: 'idle' }),
}))
