import { create } from 'zustand'
import { addPet } from '../../clients/pet/addPet'

export type AddPetData = Awaited<ReturnType<ReturnType<typeof addPet>['unwrap']>>

/**
 * State and actions of the `POST /pet` store.
 */
export type AddPetStore = {
  data: AddPetData | undefined
  error: unknown
  status: 'idle' | 'loading' | 'success' | 'error'
  run: (...args: Parameters<typeof addPet>) => Promise<AddPetData | undefined>
  reset: () => void
}

/**
 * Zustand store for `POST /pet`.
 * `run` calls the client, keeps the last result in `data` and the last failure in `error`.
 */
export const useAddPetStore = create<AddPetStore>()((set) => ({
  data: undefined,
  error: undefined,
  status: 'idle',
  run: async (...args) => {
    set({ status: 'loading', error: undefined })
    try {
      const data = await addPet(...args).unwrap()
      set({ data, status: 'success' })
      return data
    } catch (error) {
      set({ error, status: 'error' })
      return undefined
    }
  },
  reset: () => set({ data: undefined, error: undefined, status: 'idle' }),
}))
