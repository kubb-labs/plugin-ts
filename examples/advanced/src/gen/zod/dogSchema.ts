import * as z from 'zod'
import { imageSchema } from './imageSchema'

/**
 * Dog
 */
export const dogSchema = z.strictObject({
  type: z.string().min(1),
  name: z.string(),
  /**
   * @example 'linode/debian10'
   */
  image: imageSchema.nullish(),
})

export type DogSchemaType = z.infer<typeof dogSchema>
