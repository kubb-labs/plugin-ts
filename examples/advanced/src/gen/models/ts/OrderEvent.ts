import type { OrderPlacedEvent } from './OrderPlacedEvent'
import type { OrderShippedEvent } from './OrderShippedEvent'
import type { PingEvent } from './PingEvent'

export type OrderEvent = OrderPlacedEvent | OrderShippedEvent | PingEvent
