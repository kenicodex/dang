import { toArray, toPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { Paginated } from '@/types/common'
import type { Event, EventTicket } from '@/types/events'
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

export interface EventListParams {
  /** 1-based page number. */
  page?: number
  /** Items per page (API default 20). */
  pageSize?: number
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

/** POST /events (Admin). Required: title, type, startsAt, endsAt. */
export interface CreateEventInput {
  title: string
  description?: string
  type: 'LIVE_ROOM' | 'WORKSHOP' | 'AMA' | 'GENERAL'
  minTier?: 'FREE' | 'BABY' | 'BOSS' | 'LEADER' | 'INNER_CIRCLE'
  startsAt: string
  endsAt: string
  category?: string
  locationType?: 'IN_PERSON' | 'VIRTUAL' | 'HYBRID'
  address?: string
  imageUrl?: string
  priceMinorUnits?: number
  currency?: string
  capacity?: number
  organizerName?: string
  organizerContact?: string
  tags?: string[]
  agendaItems?: {
    time: string
    endTime?: string
    title: string
    description?: string
  }[]
  speakers?: {
    name: string
    role?: string
    type?: string
    company?: string
    avatarUrl?: string
  }[]
  faqs?: { question: string; answer: string }[]
}

/** PATCH /events/{id} (Admin). Every field is optional. */
export type UpdateEventInput = Partial<Omit<CreateEventInput, 'type'>>

/** Shapes not published in the spec. Fields are guesses. */
export interface EventPrice {
  price: number
  discount?: number
  processingFee?: number
  total: number
  currency?: string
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
  /** Paystack transaction reference for a paid RSVP, used to open the payment popup. */
  reference?: string
  checkoutUrl?: string
  [key: string]: unknown
}

export interface EventsService {
  listEvents: (params?: EventListParams) => Promise<Paginated<Event>>
  getEvent: (id: string) => Promise<Event | undefined>
  /** GET /events/mine with no tab filter: every event the viewer is tied to. */
  listAllMyEvents: () => Promise<Event[]>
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
  createEvent: (input: CreateEventInput) => Promise<Event>
  updateEvent: (id: string, input: UpdateEventInput) => Promise<Event>
  attachRecording: (id: string, recordingUrl: string) => Promise<void>
  checkInTicket: (ticketCode: string) => Promise<EventTicket>
  cancelTicket: (ticketId: string, reason: string) => Promise<void>
  /** The Daily room to join and this member's token. isHost is true for the event host. */
  createJoinToken: (id: string) => Promise<{
    token: string
    roomUrl: string
    isHost?: boolean
    [key: string]: unknown
  }>
}

/**
 * GET /events/mine. The spec gives no item shape. Items may be plain events or wrap the event
 * with its ticket (for example { event, ticket }). Both become a flat Event with myTicket set.
 */
function unwrapMyEvent(item: Record<string, any>): Event {
  const inner = (item.event ?? item.item ?? item) as Event
  const ticket = item.myTicket ?? item.ticket ?? inner.myTicket ?? null
  return { ...inner, myTicket: ticket ?? undefined }
}

export function createEventsService(
  client: ApiClientInterface = apiClient,
): EventsService {
  return {
    listEvents: (params) =>
      client.get('/events', params as any).then((v) => {
        const page = toPage<Event>(v)
        const raw = (v ?? {}) as {
          hasNext?: unknown
          hasMore?: unknown
          page?: unknown
          totalPages?: unknown
          total?: unknown
        }
        const currentPage =
          typeof raw.page === 'number' ? raw.page : (params?.page ?? 1)
        const pageSize = params?.pageSize ?? 20
        // Prefer the server's flags. Otherwise use the page counters, then a full-page check.
        const hasMore =
          typeof raw.hasNext === 'boolean'
            ? raw.hasNext
            : typeof raw.hasMore === 'boolean'
              ? raw.hasMore
              : typeof raw.totalPages === 'number'
                ? currentPage < raw.totalPages
                : page.items.length >= pageSize
        return { ...page, hasMore }
      }),
    getEvent: (id) => client.get(`/events/${id}`),
    listAllMyEvents: () =>
      client
        .get('/events/mine')
        .then((v) => toArray<Record<string, any>>(v).map(unwrapMyEvent)),
    listMyEvents: (tab) =>
      client
        .get('/events/mine', { tab })
        .then((v) => toArray<Record<string, any>>(v).map(unwrapMyEvent)),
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
    createEvent: (input) => client.post('/events', input),
    updateEvent: (id, input) => client.patch(`/events/${id}`, input),
    // The spec documents no body for this route. Sending the URL is a guess to confirm.
    attachRecording: (id, recordingUrl) =>
      client.patch(`/events/${id}/recording`, { recordingUrl }),
    checkInTicket: (ticketCode) =>
      client.post(`/events/tickets/code/${ticketCode}/check-in`),
    cancelTicket: (ticketId, reason) =>
      client.patch(`/events/tickets/${ticketId}/cancel`, { reason }),
    createJoinToken: (id) => client.post(`/events/${id}/join-token`),
  }
}

export const eventsApi: EventsService = createEventsService()
export type { PaymentKind }
