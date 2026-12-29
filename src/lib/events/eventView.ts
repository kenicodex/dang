import type { Event, EventTicket } from '@/types/events'

/** Event image: the API's imageUrl. */
/** The event's main image, or its first venue photo when no main image is set. */
export function eventImageUrl(event: Pick<Event, 'imageUrl' | 'venuePhotos'>) {
  return event.imageUrl || event.venuePhotos?.[0] || undefined
}

export function eventStart(event: Pick<Event, 'startsAt'>): Date {
  return new Date(event.startsAt ?? '')
}

/** Formats in the event's own timezone, so every viewer sees the time the host set. */
function formatIn(
  date: Date,
  timezone: string | null | undefined,
  options: Intl.DateTimeFormatOptions,
) {
  // Some endpoints send events without a valid start; show nothing rather than crash.
  if (Number.isNaN(date.getTime())) return ''
  try {
    return new Intl.DateTimeFormat('en-US', {
      ...options,
      timeZone: timezone || undefined,
    }).format(date)
  } catch {
    return new Intl.DateTimeFormat('en-US', options).format(date)
  }
}

/** "10:35 PM" */
export function eventStartTime(event: Event): string {
  return formatIn(eventStart(event), event.timezone, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** "Dec 17" */
export function eventStartDate(event: Event): string {
  return formatIn(eventStart(event), event.timezone, {
    month: 'short',
    day: 'numeric',
  })
}

/** Month and day parts for the date badge on cards. */
export function eventDateParts(event: Event) {
  const month = formatIn(eventStart(event), event.timezone, { month: 'short' })
  const day = formatIn(eventStart(event), event.timezone, { day: 'numeric' })
  return { month: month.toUpperCase(), day }
}

/** "Dec 17 · 10:35 PM" */
export function eventWhen(event: Event): string {
  return `${eventStartDate(event)} · ${eventStartTime(event)}`
}

export function eventIsVirtual(event: Pick<Event, 'locationType'>) {
  return event.locationType === 'VIRTUAL'
}

export function eventWhere(event: Event): string {
  if (eventIsVirtual(event)) return 'Online'
  return event.address || 'Location to be announced'
}

/** "Free", or the price in its currency, for example "NGN 25,000". */
export function eventPriceLabel(event: Event): string {
  const minor = event.priceMinorUnits ?? 0
  if (minor === 0) return 'Free'
  const amount = minor / 100
  const currency = event.currency || 'NGN'
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toLocaleString()}`
  }
}

/** "2 hr 30 min", or "45 min" when under an hour. Empty when the API sent no duration. */
export function eventDurationLabel(
  event: Pick<Event, 'durationMinutes'>,
): string {
  const minutes = event.durationMinutes ?? 0
  if (minutes <= 0) return ''
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest ? `${hours} hr ${rest} min` : `${hours} hr`
}

/** "Ends 11:24 PM" style end time, in the event's timezone. */
export function eventEndTime(
  event: Pick<Event, 'endsAt' | 'timezone'>,
): string {
  if (!event.endsAt) return ''
  return formatIn(new Date(event.endsAt), event.timezone, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export type TicketTone = 'success' | 'warning' | 'danger' | 'muted'

/**
 * What the viewer's ticket means for the RSVP card. The spec does not list ticket
 * statuses, so unknown values count as confirmed; FAILED comes from a real response.
 */
export function ticketStatusInfo(ticket: EventTicket): {
  label: string
  tone: TicketTone
} {
  if (ticket.checkedInAt) return { label: 'Checked in', tone: 'success' }
  const status = String(ticket.status ?? '').toUpperCase()
  if (status === 'CANCELLED' || status === 'CANCELED')
    return { label: 'RSVP cancelled', tone: 'muted' }
  if (status === 'REFUNDED') return { label: 'Refunded', tone: 'muted' }
  if (status === 'FAILED')
    return { label: 'Payment not completed', tone: 'danger' }
  if (status === 'PENDING') return { label: 'Payment pending', tone: 'warning' }
  return { label: "You're going", tone: 'success' }
}

/** True when the viewer holds a ticket that is not cancelled, failed or refunded. */
export function viewerIsGoing(event: Pick<Event, 'myTicket'>): boolean {
  const ticket = event.myTicket
  if (!ticket) return false
  return (
    ticketStatusInfo(ticket).tone === 'success' ||
    ticketStatusInfo(ticket).tone === 'warning'
  )
}
