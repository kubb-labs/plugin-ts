import { create } from 'zustand'
import { getPetById } from '../../clients/pet/getPetById'

export type GetPetByIdData = Awaited<ReturnType<ReturnType<typeof getPetById>['unwrap']>>

/**
 * State and actions of the `GET /pet/{petId}` store.
 */
export type GetPetByIdStore = {
  data: GetPetByIdData | undefined
  error: unknown
  status: 'idle' | 'loading' | 'success' | 'error'
  run: (...args: Parameters<typeof getPetById>) => Promise<GetPetByIdData | undefined>
  reset: () => void
}

/**
 * Zustand store for `GET /pet/{petId}`.
 * `run` calls the client and keeps the result in `data` or the failure in `error`.
 * Only the latest call writes the state, and `reset` drops calls still in flight. Each caller still gets its own result.
 */
export const useGetPetByIdStore = create<GetPetByIdStore>()((set) => {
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
        const data = await getPetById(...args).unwrap()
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
