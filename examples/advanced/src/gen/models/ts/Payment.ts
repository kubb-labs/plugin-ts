import type { PaymentMethodEnumKey } from './PaymentMethodEnum'

/**
 * @description A payment for a store order
 * @see http://swagger.io Payment model
 */
export type Payment = {
  id: number
  method?: PaymentMethodEnumKey
  creditCard?: string
  billingAddress?: string
  labels?: Array<string>
  /**
   * @description The error of the last failed attempt, as a JSON document
   * @contentSchema PaymentError
   */
  lastError?: string
  signature?: string
}
