import type {
  RequestStatus,
  SupportRequest,
  SupportTicket,
  SupportTicketStatus,
} from '@/types/support'

const STATUS_MAP: Record<SupportTicketStatus, RequestStatus> = {
  IN_PROGRESS: 'in_progress',
  REQUIRES_ACTION: 'requires_action',
  RESOLVED: 'resolved',
  NOT_RESOLVED: 'not_resolved',
}

export function toRequestStatus(status: SupportTicketStatus): RequestStatus {
  return STATUS_MAP[status] ?? 'in_progress'
}

function formatDate(value?: string): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

function formatTime(value?: string): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** Maps an API support ticket onto the view model the support screens render. */
export function toSupportRequest(ticket: SupportTicket): SupportRequest {
  const body = ticket.body ?? ''
  const submitted = formatDate(ticket.createdAt)
  const submittedTime = formatTime(ticket.createdAt)
  const updated = formatDate(ticket.updatedAt)
  return {
    id: ticket.id,
    category: ticket.categoryName ?? '',
    subject: ticket.subject?.trim() || body.slice(0, 48) || 'Support request',
    message: body,
    status: toRequestStatus(ticket.status),
    submittedAt: [submitted, submittedTime].filter(Boolean).join(', '),
    updatedLabel: updated ? `Updated ${updated}` : '',
    messages: (ticket.messages ?? []).map((message) => ({
      id: message.id,
      fromSupport: !!message.isFromSupport,
      content: message.body,
      time: formatTime(message.createdAt),
    })),
  }
}
