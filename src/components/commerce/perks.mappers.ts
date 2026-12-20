import type { TesterStatus } from '@/types/commerce'
import type { TesterApplication } from '@/types/perks'

// Response shapes for /perks are not published in the spec, so every read below
// is tolerant: it accepts the camelCase field names the request DTOs use and
// falls back to nulls. Verify against a real response and tighten.

type Raw = Record<string, unknown>

const asObject = (v: unknown): Raw =>
  v && typeof v === 'object' ? (v as Raw) : {}

const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim().length > 0 ? v : undefined

const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined

const date = (v: unknown): Date | undefined => {
  if (typeof v !== 'string' && typeof v !== 'number') return undefined
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? undefined : d
}

/** Member-facing drop, shaped for the Dang Lifestyle screens. Prices are in major units. */
export interface MemberDrop {
  id: string
  title: string
  description?: string
  coverUrl?: string
  productUrl?: string
  price?: number
  compareAtPrice?: number
  currency: string
  /** When the member-only window closes and the drop goes public. */
  closesAt?: Date
  testerStatus: TesterStatus
  applicationId?: string
}

/** Maps a tester application status string to the screen state. */
export function toTesterStatus(status: unknown): TesterStatus {
  switch (String(status ?? '').toUpperCase()) {
    case 'PENDING':
    case 'UNDER_REVIEW':
    case 'SUBMITTED':
      return 'pending'
    case 'SELECTED':
    case 'ACCEPTED':
    case 'SHIPPED':
      return 'selected'
    case 'REJECTED':
    case 'DECLINED':
      return 'rejected'
    case 'COMPLETED':
    case 'FEEDBACK_SUBMITTED':
      return 'completed'
    default:
      return 'none'
  }
}

export function toMemberDrop(
  raw: unknown,
  applications: TesterApplication[] = [],
): MemberDrop | undefined {
  const r = asObject(raw)
  const id = str(r.id)
  if (!id) return undefined

  const embedded = asObject(r.myTesterApplication ?? r.myApplication)
  const application =
    applications.find((a) => a.dropId === id) ??
    (str(embedded.id) ? (embedded as TesterApplication) : undefined)

  const windowStart = date(r.memberWindowStartsAt)
  const windowHours = num(r.memberWindowHours)
  const closesAt =
    date(r.memberWindowEndsAt) ??
    date(r.publicStartsAt) ??
    (windowStart && windowHours
      ? new Date(windowStart.getTime() + windowHours * 3_600_000)
      : undefined) ??
    date(r.endsAt)

  // Amounts arrive in minor units (kobo for NGN), as the create DTO takes them.
  const minor = (v: unknown) => {
    const n = num(v)
    return n === undefined ? undefined : n / 100
  }

  return {
    id,
    title: str(r.title) ?? 'Untitled drop',
    description: str(r.description),
    coverUrl: str(r.imageUrl) ?? str(r.coverUrl),
    productUrl: str(r.productUrl),
    price: minor(r.priceMinorUnits ?? r.price),
    compareAtPrice: minor(r.compareAtPriceMinorUnits ?? r.compareAtPrice),
    currency: str(r.currency) ?? 'NGN',
    closesAt,
    testerStatus: application ? toTesterStatus(application.status) : 'none',
    applicationId: application?.id,
  }
}

export function toMemberDrops(
  rawDrops: unknown[],
  applications: TesterApplication[] = [],
): MemberDrop[] {
  return rawDrops
    .map((d) => toMemberDrop(d, applications))
    .filter((d): d is MemberDrop => !!d)
}

/** Reads a purchase URL from GET /perks/drops/{id}/purchase-link, tolerant of field name. */
export function purchaseUrlOf(link: unknown): string | undefined {
  const r = asObject(link)
  return str(r.url) ?? str(r.purchaseUrl) ?? str(r.link)
}

/** Reads the active member discount from GET /perks/discount/me. Null when there is none. */
export function memberDiscountOf(
  discount: unknown,
): { percentage: number; expiresAt?: Date } | null {
  const r = asObject(discount)
  if (r.active === false) return null
  const percentage =
    num(r.percentage) ?? num(r.percentOff) ?? num(r.discountPercent)
  if (!percentage) return null
  return { percentage, expiresAt: date(r.expiresAt) }
}
