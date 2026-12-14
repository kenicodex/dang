import { toArray, toPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { Paginated, PaginationParams } from '@/types/common'
import type { Event } from '@/types/events'
import type {
  PaymentKind,
  PaymentMethodKind,
  PaymentProvider,
} from '@/types/payments'

export type EventWhen = 'today' | 'week' | 'month' | 'past'
export type EventTicketPrice = 'free' | 'paid'
export type EventLocationType = 'VIRTUAL' | 'IN_PERSON' | 'HYBRID'
export type EventDuration = 'short' | 'half_day' | 'full_day' | 'multi_day'
export type MyEventsTab = 'upcoming' | 'saved' | 'completed' | 'cancelled'

export interface EventListParams extends PaginationParams {
  category?: string
  when?: EventWhen
  virtual?: boolean
  q?: string
  price?: EventTicketPrice
  ageGroup?: string
  duration?: EventDuration
  locationType?: EventLocationType
  location?: string
}

export interface RsvpInput {
  provider?: PaymentProvider
  method?: PaymentMethodKind
  saveCard?: boolean
  savedCardId?: string
  fullName: string
  email: string
  dietaryOption?: string
  couponCode?: string
}

/** Shapes not published in the spec. Fields are guesses. */
export interface EventPrice {
  price: number
  discount?: number
  processingFee?: number
  total: number
  currency?: string
  [key: string]: unknown
}

export interface EventTicket {
  id: string
  eventId?: string
  qrCode?: string
  status?: string
  [key: string]: unknown
}

export interface EventCalendarDay {
  date: string
  events: Event[]
  [key: string]: unknown
}

/** Response shape not published. The ticket id and checkout link are read if present. */
export interface RsvpResult {
  ticketId?: string
  checkoutUrl?: string
  [key: string]: unknown
}

export interface EventsService {
  listEvents: (params?: EventListParams) => Promise<Paginated<Event>>
  getEvent: (id: string) => Promise<Event | undefined>
  listMyEvents: (tab: MyEventsTab) => Promise<Event[]>
  getCalendar: (month: string) => Promise<EventCalendarDay[]>
  downloadCalendarFile: (id: string) => Promise<string>
  recordRecordingView: (id: string) => Promise<void>
  rsvp: (id: string, input: RsvpInput) => Promise<RsvpResult>
  getPrice: (id: string, coupon?: string) => Promise<EventPrice>
  joinWaitlist: (id: string) => Promise<void>
  leaveWaitlist: (id: string) => Promise<void>
  saveEvent: (id: string) => Promise<void>
  unsaveEvent: (id: string) => Promise<void>
  getTicket: (ticketId: string) => Promise<EventTicket>
  cancelTicket: (ticketId: string, reason: string) => Promise<void>
  createJoinToken: (
    id: string,
  ) => Promise<{ token: string; [key: string]: unknown }>
}

export function createEventsService(
  client: ApiClientInterface = apiClient,
): EventsService {
  return {
    listEvents: (params) =>
      client.get('/events', params as any).then((v) => toPage<Event>(v)),
    getEvent: (id) => client.get(`/events/${id}`),
    listMyEvents: (tab) =>
      client.get('/events/mine', { tab }).then((v) => toArray<Event>(v)),
    getCalendar: (month) =>
      client
        .get('/events/calendar', { month })
        .then((v) => toArray<EventCalendarDay>(v)),
    downloadCalendarFile: (id) => client.get(`/events/${id}/calendar.ics`),
    recordRecordingView: (id) => client.post(`/events/${id}/recording/view`),
    rsvp: (id, input) => client.post<RsvpResult>(`/events/${id}/rsvp`, input),
    getPrice: (id, coupon) =>
      client.get(`/events/${id}/price`, coupon ? { coupon } : undefined),
    joinWaitlist: (id) => client.post(`/events/${id}/waitlist`),
    leaveWaitlist: (id) => client.delete(`/events/${id}/waitlist`),
    saveEvent: (id) => client.post(`/events/${id}/save`),
    unsaveEvent: (id) => client.delete(`/events/${id}/save`),
    getTicket: (ticketId) => client.get(`/events/tickets/${ticketId}`),
    cancelTicket: (ticketId, reason) =>
      client.patch(`/events/tickets/${ticketId}/cancel`, { reason }),
    createJoinToken: (id) => client.post(`/events/${id}/join-token`),
  }
}

export const eventsApi: EventsService = createEventsService()
export type { PaymentKind }
