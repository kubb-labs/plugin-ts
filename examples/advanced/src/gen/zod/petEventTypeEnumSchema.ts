import * as z from 'zod'

/**
 * The kind of change that occurred
 */
export const petEventTypeEnumSchema = z.enum(['created', 'updated', 'deleted'])

export type PetEventTypeEnumSchemaType = z.infer<typeof petEventTypeEnumSchema>
