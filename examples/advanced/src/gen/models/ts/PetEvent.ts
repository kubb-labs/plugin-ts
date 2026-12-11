import type { Pet } from './Pet'
import type { PetEventTypeEnumKey } from './PetEventTypeEnum'

export type PetEvent = {
  /**
   * @description The kind of change that occurred
   */
  type: PetEventTypeEnumKey
  pet: Pet
  /**
   * Format: `date-time`
   */
  timestamp?: string
}
