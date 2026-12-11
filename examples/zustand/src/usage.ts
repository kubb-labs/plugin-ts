import { useAddPetStore, useGetInventoryStore, useGetPetByIdStore } from './gen/stores'

// Compile-time checks that the generated stores keep the client's types.
export async function usage() {
  const pet = await useGetPetByIdStore.getState().run({ path: { petId: 1n } })
  // The spec returns JSON or XML, so the data is `Pet | string`, the same as the client.
  if (typeof pet === 'object') pet.name satisfies string

  // @ts-expect-error `path.petId` is required
  await useGetPetByIdStore.getState().run({ path: {} })

  await useAddPetStore.getState().run({ body: { name: 'doggie', photoUrls: [] } })
  await useGetInventoryStore.getState().run()

  useGetPetByIdStore.getState().status satisfies 'idle' | 'loading' | 'success' | 'error'
}
