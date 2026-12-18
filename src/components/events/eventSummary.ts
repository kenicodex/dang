import type { Event } from '@/types/events'
import {
  eventStartDate,
  viewerIsGoing,
  eventStartTime,
  eventIsVirtual,
  eventPriceLabel,
} from '@/lib/events/eventView'

/** Seats left at or below this show as urgent. */
export const URGENT_SEATS = 10

/** Reads the fields the event response provides, and turns them into the card's lines. */
export function summarise(event: Event) {
  const going = viewerIsGoing(event) || event.rsvpStatus === 'yes'
  const seats = event.seatsRemaining
  const unlimited = seats === null
  const soldOut = seats === 0
  const waitlist = soldOut && (event.waitlistCount ?? 0) > 0

  const when = [eventStartDate(event), eventStartTime(event)]
    .filter(Boolean)
    .join(' · ')
  const where = eventIsVirtual(event)
    ? 'Online'
    : event.address || event.address || 'Location to be announced'
  const host = event.organizerName || event.host

  const price = eventPriceLabel(event)

  const attendeeCount = event.attendeeCount ?? 0
  const attendance =
    attendeeCount > 0 ? `${attendeeCount.toLocaleString()} going` : undefined

  let capacity: { text: string; urgent: boolean } | undefined
  if (soldOut)
    capacity = {
      text: waitlist ? 'Sold out · waitlist open' : 'Sold out',
      urgent: true,
    }
  else if (unlimited) capacity = { text: 'Unlimited seats', urgent: false }
  else if (seats !== undefined)
    capacity = { text: `${seats} seats left`, urgent: seats < URGENT_SEATS }

  return {
    going,
    when,
    where,
    host,
    price,
    attendance,
    capacity,
    soldOut,
    waitlist,
  }
}
