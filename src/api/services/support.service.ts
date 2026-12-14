import { toObject, toPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { Paginated } from '@/types/common'
import type {
  CreateSupportTicketInput,
  ListSupportTicketsParams,
  ReplyToTicketInput,
  SupportReplyTime,
  SupportTicket,
  SupportTicketCounts,
  SupportTicketMessage,
} from '@/types/support'

export interface SupportService {
  /** Contact support. Up to 5 open tickets at a time. */
  createTicket: (input: CreateSupportTicketInput) => Promise<SupportTicket>
  listTickets: (
    params?: ListSupportTicketsParams,
  ) => Promise<Paginated<SupportTicket>>
  getTicketCounts: () => Promise<SupportTicketCounts>
  getReplyTime: () => Promise<SupportReplyTime>
  getTicket: (id: string) => Promise<SupportTicket | undefined>
  /** Reply on a ticket. A resolved ticket reopens. */
  replyToTicket: (
    id: string,
    input: ReplyToTicketInput,
  ) => Promise<SupportTicketMessage>
  /** A 15-minute link to an attachment on one of my tickets. */
  getAttachmentLink: (id: string) => Promise<{ url: string }>
}

export function createSupportService(
  client: ApiClientInterface = apiClient,
): SupportService {
  return {
    createTicket: (input) =>
      client.post<SupportTicket>('/support/tickets', input),
    listTickets: (params) =>
      client
        .get(
          '/support/tickets',
          params as Record<string, string | number> | undefined,
        )
        .then((v) => toPage<SupportTicket>(v)),
    getTicketCounts: () =>
      client
        .get<SupportTicketCounts>('/support/tickets/counts')
        .then((v) => toObject<SupportTicketCounts>(v) ?? {}),
    getReplyTime: () => client.get<SupportReplyTime>('/support/reply-time'),
    getTicket: (id) =>
      client
        .get(`/support/tickets/${encodeURIComponent(id)}`)
        .then((v) => toObject<SupportTicket>(v)),
    replyToTicket: (id, input) =>
      client.post<SupportTicketMessage>(
        `/support/tickets/${encodeURIComponent(id)}/messages`,
        input,
      ),
    getAttachmentLink: (id) =>
      client.get<{ url: string }>(
        `/support/attachments/${encodeURIComponent(id)}`,
      ),
  }
}

export const supportApi: SupportService = createSupportService()
