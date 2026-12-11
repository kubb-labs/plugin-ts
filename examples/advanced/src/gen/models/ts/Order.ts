import type { OrderHttpStatusEnumKey } from './OrderHttpStatusEnum'
import type { OrderOrderTypeEnumKey } from './OrderOrderTypeEnum'
import type { OrderParamsStatusEnumKey } from './OrderParamsStatusEnum'
import type { OrderStatusEnumKey } from './OrderStatusEnum'

export type Order = {
  /**
   * Format: `int64`
   * @example 10
   */
  id?: number
  /**
   * Format: `int64`
   * @example 198772
   */
  petId?: number
  params?: {
    /**
     * @description Order Status
     * @example approved
     */
    status: OrderParamsStatusEnumKey
    type: string
  }
  /**
   * Format: `int32`
   * @example 7
   */
  quantity?: number
  orderType?: OrderOrderTypeEnumKey
  /**
   * @description Order Status
   * @example approved
   */
  type?: string
  /**
   * Format: `date-time`
   */
  shipDate?: string
  /**
   * @description Order Status
   * @example approved
   */
  status?: OrderStatusEnumKey
  /**
   * @description HTTP Status
   * @example 200
   */
  http_status?: OrderHttpStatusEnumKey
  complete?: boolean
}
