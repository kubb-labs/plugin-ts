import * as z from 'zod'
import { categorySchema } from './categorySchema'
import { petStatusEnumSchema } from './petStatusEnumSchema'
import { tagTagSchema } from './tag/tagSchema'

export const petSchema = z.object({
  /**
   * @example 10
   */
  id: z.int().optional(),
  get parent(): z.ZodOptional<z.ZodArray<typeof petSchema>> {
    return z.array(petSchema).optional()
  },
  signature: z
    .string()
    .regex(/^data:image\/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/]+={0,2})$/)
    .optional(),
  /**
   * @example 'doggie'
   */
  name: z.string(),
  url: z.url().max(255).optional(),
  category: categorySchema.optional(),
  photoUrls: z.array(z.string()),
  tags: z.array(tagTagSchema).optional(),
  /**
   * pet status in the store
   */
  status: petStatusEnumSchema.optional(),
})

export type PetSchemaType = z.infer<typeof petSchema>
