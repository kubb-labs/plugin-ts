import * as z from 'zod'

export const categorySchema = z.object({
  /**
   * @example 1
   */
  id: z.int().optional(),
  /**
   * @example 'Dogs'
   */
  name: z.string().optional(),
})

export type CategorySchemaType = z.infer<typeof categorySchema>
