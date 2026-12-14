import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { supportApi } from '@/api/services/support.service'
import type {
  CreateSupportTicketInput,
  ListSupportTicketsParams,
  ReplyToTicketInput,
} from '@/types/support'

export const supportKeys = {
  all: ['support'] as const,
  tickets: (params?: ListSupportTicketsParams) =>
    ['support', 'tickets', params ?? {}] as const,
  counts: ['support', 'counts'] as const,
  replyTime: ['support', 'reply-time'] as const,
  ticket: (id: string) => ['support', 'ticket', id] as const,
}

export function useSupportTickets(params?: ListSupportTicketsParams) {
  return useQuery({
    queryKey: supportKeys.tickets(params),
    queryFn: () => supportApi.listTickets(params),
  })
}

export function useSupportTicketCounts() {
  return useQuery({
    queryKey: supportKeys.counts,
    queryFn: () => supportApi.getTicketCounts(),
  })
}

export function useSupportReplyTime() {
  return useQuery({
    queryKey: supportKeys.replyTime,
    queryFn: () => supportApi.getReplyTime(),
    staleTime: 60 * 60 * 1000,
  })
}

export function useSupportTicket(id: string) {
  return useQuery({
    queryKey: supportKeys.ticket(id),
    queryFn: () => supportApi.getTicket(id),
    enabled: id.length > 0,
  })
}

export function useCreateSupportTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateSupportTicketInput) =>
      supportApi.createTicket(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: supportKeys.all })
    },
  })
}

export function useReplyToTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ReplyToTicketInput }) =>
      supportApi.replyToTicket(id, input),
    onSuccess: (_message, { id }) => {
      queryClient.invalidateQueries({ queryKey: supportKeys.ticket(id) })
      queryClient.invalidateQueries({ queryKey: supportKeys.all })
    },
  })
}

export function useSupportAttachmentLink() {
  return useMutation({
    mutationFn: (id: string) => supportApi.getAttachmentLink(id),
  })
}
