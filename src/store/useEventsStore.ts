import { create } from './zustand'

export interface EventsState {
  rsvpedEventIds: string[]
  savedEventIds: string[]
  cancelledEventIds: string[]
  cancelReasons: Record<string, string>
  /** Ticket id from the RSVP response, needed to cancel. Kept on this device. */
  ticketIds: Record<string, string>
  setTicket: (eventId: string, ticketId: string) => void
  reminderEnabled: Record<string, boolean>
  rsvp: (id: string) => void
  cancelRsvp: (id: string, reason: string) => void
  toggleSave: (id: string) => void
  /** Sets the saved state directly, used for optimistic updates and rollback. */
  setSaved: (id: string, saved: boolean) => void
  toggleReminder: (id: string) => void
}

export const useEventsStore = create<EventsState>((set, get) => ({
  rsvpedEventIds: [],
  savedEventIds: [],
  cancelledEventIds: [],
  cancelReasons: {},
  ticketIds: {},
  setTicket: (eventId, ticketId) =>
    set({ ticketIds: { ...get().ticketIds, [eventId]: ticketId } }),
  reminderEnabled: {},
  rsvp: (id) => {
    if (get().rsvpedEventIds.includes(id)) return
    set({
      rsvpedEventIds: [...get().rsvpedEventIds, id],
      cancelledEventIds: get().cancelledEventIds.filter(
        (eventId) => eventId !== id,
      ),
      reminderEnabled: { ...get().reminderEnabled, [id]: true },
    })
  },
  cancelRsvp: (id, reason) =>
    set({
      rsvpedEventIds: get().rsvpedEventIds.filter((eventId) => eventId !== id),
      cancelledEventIds: [...get().cancelledEventIds, id],
      cancelReasons: { ...get().cancelReasons, [id]: reason },
    }),
  toggleSave: (id) => {
    const saved = get().savedEventIds
    set({
      savedEventIds: saved.includes(id)
        ? saved.filter((eventId) => eventId !== id)
        : [...saved, id],
    })
  },
  setSaved: (id, saved) => {
    const current = get().savedEventIds
    const has = current.includes(id)
    if (has === saved) return
    set({
      savedEventIds: saved
        ? [...current, id]
        : current.filter((eventId) => eventId !== id),
    })
  },
  toggleReminder: (id) =>
    set({
      reminderEnabled: {
        ...get().reminderEnabled,
        [id]: !get().reminderEnabled[id],
      },
    }),
}))
