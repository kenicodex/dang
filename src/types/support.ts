export type RequestStatus =
  'in_progress' | 'resolved' | 'not_resolved' | 'requires_action'

export interface SupportMessage {
  id: string
  fromSupport: boolean
  content: string
  time: string
}

export interface SupportRequest {
  id: string
  category: string
  subject: string
  message: string
  status: RequestStatus
  submittedAt: string
  updatedLabel: string
  messages: SupportMessage[]
}

export interface FAQItem {
  id: string
  question: string
  answer: string
}

export interface HelpTopic {
  id: string
  icon: string
  title: string
  description: string
  faqs: FAQItem[]
}

// ---------------------------------------------------------------------------
// API types for /support, /help and /community. Request bodies follow the spec
// (CreateTicketDto, TicketMessageDto, HelpFeedbackDto). Response shapes are not
// published, so the response types are assumptions. Field names are read only
// when present.
// ---------------------------------------------------------------------------

export type SupportTicketStatus =
  'IN_PROGRESS' | 'REQUIRES_ACTION' | 'RESOLVED' | 'NOT_RESOLVED'

export interface SupportTicketAttachment {
  id: string
  name?: string
  [key: string]: unknown
}

export interface SupportTicketMessage {
  id: string
  body: string
  isFromSupport?: boolean
  authorName?: string
  createdAt?: string
  attachments?: SupportTicketAttachment[]
  [key: string]: unknown
}

export interface SupportTicket {
  id: string
  subject?: string
  body?: string
  status: SupportTicketStatus
  categoryId?: string
  categoryName?: string
  createdAt?: string
  updatedAt?: string
  messages?: SupportTicketMessage[]
  [key: string]: unknown
}

export type SupportTicketCounts = Partial<Record<SupportTicketStatus, number>>

export interface SupportReplyTime {
  averageMinutes?: number
  label?: string
  [key: string]: unknown
}

export interface CreateSupportTicketInput {
  body: string
  subject?: string
  categoryId?: string
  attachmentUploadIds?: string[]
  source?: 'APP' | 'HELP_CENTRE'
}

export interface ReplyToTicketInput {
  body: string
  attachmentUploadIds?: string[]
}

export interface ListSupportTicketsParams {
  page?: number
  pageSize?: number
  status?: SupportTicketStatus
  q?: string
}

export interface HelpCategory {
  id: string
  name: string
  description?: string
  icon?: string
  color?: string
  questionCount?: number
  [key: string]: unknown
}

export interface HelpQuestionSummary {
  id: string
  question: string
  [key: string]: unknown
}

export interface HelpCategoryDetail extends HelpCategory {
  questions?: HelpQuestionSummary[]
}

export interface HelpArticle extends HelpQuestionSummary {
  answer: string
  categoryId?: string
  helpfulCount?: number
}

export interface CommunityInfo {
  name?: string
  tagline?: string
  defaultHomeTab?: string
  guidelines?: string
  supportEmail?: string
  [key: string]: unknown
}
