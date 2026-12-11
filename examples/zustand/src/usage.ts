import { useAddPetStore, useGetInventoryStore, useGetPetByIdStore } from './gen/stores'

// Compile-time checks that the generated stores keep the client's types.
export async function usage() {
  const pet = await useGetPetByIdStore.getState().run({ path: { petId: 1n } })
  // The spec returns JSON or XML, so the data is `Pet | string`, the same as the client.
  if (typeof pet === 'object') pet.name satisfies string

  // `path.petId` is required, so an empty `path` is not a valid argument.
  type RunOptions = Parameters<ReturnType<typeof useGetPetByIdStore.getState>['run']>[0]
  const emptyPathIsValid: { path: {} } extends RunOptions ? true : false = false

  await useAddPetStore.getState().run({ body: { name: 'doggie', photoUrls: [] } })
  await useGetInventoryStore.getState().run()

  emptyPathIsValid satisfies false
  useGetPetByIdStore.getState().status satisfies 'idle' | 'loading' | 'success' | 'error'
}
