import type { RequestStatus } from '@/types/support'

export const STATUS_META: Record<
  RequestStatus,
  { label: string; tone: 'success' | 'warning' | 'danger' | 'info' }
> = {
  resolved: { label: 'Resolved', tone: 'success' },
  in_progress: { label: 'In Progress', tone: 'warning' },
  not_resolved: { label: 'Not Resolved', tone: 'danger' },
  requires_action: { label: 'Requires action', tone: 'info' },
}
