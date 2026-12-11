import type { OrderEvent } from '../models/ts/OrderEvent'
import { createOrderPlacedEventFaker } from './createOrderPlacedEventFaker'
import { createOrderShippedEventFaker } from './createOrderShippedEventFaker'
import { createPingEventFaker } from './createPingEventFaker'
import { fakerEN as faker } from '@faker-js/faker'

export function createOrderEventFaker(data?: Partial<OrderEvent>): OrderEvent {
  return (data ?? faker.helpers.arrayElement([createOrderPlacedEventFaker(), createOrderShippedEventFaker(), createPingEventFaker()])) as OrderEvent
}
