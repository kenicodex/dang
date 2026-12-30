import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { useEventsStore } from '@/store/useEventsStore'
import { useUIStore } from '@/store/useUIStore'

import {
  eventsApi,
  type EventListParams,
  type MyEventsTab,
  type RsvpInput,
} from '@/api/services/events.service'

export const eventsKeys = {
  all: ['events'] as const,
  list: (params?: EventListParams) =>
    [...eventsKeys.all, 'list', params ?? {}] as const,
  detail: (id: string) => [...eventsKeys.all, 'detail', id] as const,
  mine: (tab: MyEventsTab) => [...eventsKeys.all, 'mine', tab] as const,
  calendar: (month: string) => [...eventsKeys.all, 'calendar', month] as const,
  price: (id: string, coupon?: string) =>
    [...eventsKeys.all, 'price', id, coupon ?? ''] as const,
  ticket: (ticketId: string) =>
    [...eventsKeys.all, 'ticket', ticketId] as const,
}

export function useEvents(params?: EventListParams) {
  return useQuery({
    queryKey: eventsKeys.list(params),
    queryFn: () => eventsApi.listEvents(params),
  })
}

const EVENTS_PAGE_SIZE = 20

/**
 * Paginated events list for infinite scroll. GET /events takes page (1-based)
 * and pageSize. Pages merge into `{ items, hasMore, total }`.
 */
export function useInfiniteEvents(params?: EventListParams) {
  return useInfiniteQuery({
    queryKey: [...eventsKeys.all, 'infinite', params ?? {}] as const,
    queryFn: ({ pageParam }) =>
      eventsApi.listEvents({
        ...params,
        page: pageParam,
        pageSize: EVENTS_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _all, lastPageParam) =>
      lastPage.hasMore ? lastPageParam + 1 : undefined,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.items),
      total: data.pages[0]?.total ?? 0,
      hasMore: data.pages[data.pages.length - 1]?.hasMore ?? false,
    }),
    placeholderData: keepPreviousData,
  })
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: eventsKeys.detail(id),
    queryFn: () => eventsApi.getEvent(id),
    enabled: id.length > 0,
  })
}

/** Every event the viewer is tied to, with no tab filter. */
export function useAllMyEvents() {
  return useQuery({
    queryKey: [...eventsKeys.all, 'mine', 'all'] as const,
    queryFn: () => eventsApi.listAllMyEvents(),
  })
}

export function useMyEvents(tab: MyEventsTab) {
  return useQuery({
    queryKey: eventsKeys.mine(tab),
    queryFn: () => eventsApi.listMyEvents(tab),
  })
}

export function useEventCalendar(month: string) {
  return useQuery({
    queryKey: eventsKeys.calendar(month),
    queryFn: () => eventsApi.getCalendar(month),
    enabled: month.length > 0,
  })
}

export function useEventPrice(id: string, coupon?: string) {
  return useQuery({
    queryKey: eventsKeys.price(id, coupon),
    queryFn: () => eventsApi.getPrice(id, coupon),
    enabled: id.length > 0,
  })
}

export function useTicket(ticketId: string) {
  return useQuery({
    queryKey: eventsKeys.ticket(ticketId),
    queryFn: () => eventsApi.getTicket(ticketId),
    enabled: ticketId.length > 0,
  })
}

function useInvalidateEvents() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: eventsKeys.all })
}

export function useRsvp() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RsvpInput }) =>
      eventsApi.rsvp(id, input),
    onSuccess: invalidate,
  })
}

export function useCancelTicket() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: ({ ticketId, reason }: { ticketId: string; reason: string }) =>
      eventsApi.cancelTicket(ticketId, reason),
    onSuccess: invalidate,
  })
}

/**
 * Saving is optimistic: the store flips at once, the request runs in a queue
 * (mutations with the same scope run one after another, in order), and a
 * failure puts the event back and shows a message.
 */
export function useSaveEvent() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    scope: { id: 'event-save-queue' },
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) =>
      saved ? eventsApi.saveEvent(id) : eventsApi.unsaveEvent(id),
    onMutate: ({ id, saved }) => {
      const previous = useEventsStore.getState().savedEventIds.includes(id)
      useEventsStore.getState().setSaved(id, saved)
      return { id, previous }
    },
    onError: (error, _vars, context) => {
      if (context)
        useEventsStore.getState().setSaved(context.id, context.previous)
      useUIStore
        .getState()
        .showToast(
          error instanceof Error && error.message
            ? error.message
            : "Couldn't update your saved events.",
          'error',
        )
    },
    onSettled: invalidate,
  })
}

export function useWaitlist() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: ({ id, joining }: { id: string; joining: boolean }) =>
      joining ? eventsApi.joinWaitlist(id) : eventsApi.leaveWaitlist(id),
    onSuccess: invalidate,
  })
}

/** Downloads the .ics calendar file for an event, as text. */
export function useDownloadCalendarFile() {
  return useMutation({
    mutationFn: (id: string) => eventsApi.downloadCalendarFile(id),
  })
}

export function useRecordRecordingView() {
  return useMutation({
    mutationFn: (id: string) => eventsApi.recordRecordingView(id),
  })
}

export function useCreateJoinToken() {
  return useMutation({
    mutationFn: (id: string) => eventsApi.createJoinToken(id),
  })
}
