import * as z from 'zod'

/**
 * pet status in the store
 */
export const addPetRequestStatusEnumSchema = z.enum(['available', 'pending', 'sold'])

export type AddPetRequestStatusEnumSchemaType = z.infer<typeof addPetRequestStatusEnumSchema>
