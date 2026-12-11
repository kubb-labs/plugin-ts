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
 * `run` calls the client, keeps the last result in `data` and the last failure in `error`.
 */
export const useGetPetByIdStore = create<GetPetByIdStore>()((set) => ({
  data: undefined,
  error: undefined,
  status: 'idle',
  run: async (...args) => {
    set({ status: 'loading', error: undefined })
    try {
      const data = await getPetById(...args).unwrap()
      set({ data, status: 'success' })
      return data
    } catch (error) {
      set({ error, status: 'error' })
      return undefined
    }
  },
  reset: () => set({ data: undefined, error: undefined, status: 'idle' }),
}))
