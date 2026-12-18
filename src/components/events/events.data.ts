import type { Event } from '@/types/events'

export const HOME_CATEGORIES = [
  'All',
  'Finances',
  'Business',
  'Networking',
  'Social',
]

export const FILTER_CATEGORIES = [
  'Career',
  'Wellness',
  'Finance',
  'Motherhood',
  'Relationships',
  'Business',
  'Networking',
]

export const POPULAR_SEARCHES = [
  'Networking',
  'Free Events',
  'Virtual',
  'Career',
  'Wellness',
  'Finance',
  'This Weekend',
]

export interface PastEvent {
  id: string
  title: string
  host: string
  hostAvatarUrl?: string
  date: string
  time: string
  attendeeCount: number
  recordingAvailable: boolean
}

export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`
}

export function seatsUrgent(event: Event) {
  // null means unlimited seats, so never urgent.
  return event.seatsRemaining != null && event.seatsRemaining < 10
}

export function ticketIdFor(eventId: string) {
  const digits = eventId.replace(/\D/g, '').slice(-4).padStart(4, '0')
  return `EVT-${new Date().getFullYear()}-${digits}`
}

export function daysRemaining(event: Event) {
  const start = new Date(event.startsAt)
  if (Number.isNaN(start.getTime())) return 0
  const msPerDay = 86_400_000
  return Math.max(0, Math.ceil((start.getTime() - Date.now()) / msPerDay))
}
