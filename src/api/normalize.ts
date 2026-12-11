import type { Paginated } from '@/types/common'
import type { CursorPaginated } from '@/api/services/posts.service'

/**
 * List endpoints are not guaranteed to match their declared shape. These helpers turn
 * whatever arrives into a real array or page, so screens can render their empty state
 * instead of crashing on `undefined.map(...)`.
 */

/** A bare array, or an `{ items }` envelope. Anything else becomes []. */
export function toArray<T = any>(value: unknown): T[] {
  const list = Array.isArray(value)
    ? value
    : Array.isArray((value as { items?: unknown } | null | undefined)?.items)
      ? (value as { items: unknown[] }).items
      : []
  // Drop null and undefined entries, so one empty row can't crash a list.
  return list.filter((item): item is T => item !== null && item !== undefined)
}

/** Offset-paginated page. Missing counters fall back to values derived from the items. */
export function toPage<T = any>(value: unknown): Paginated<T> {
  const items = toArray<T>(value)
  const v = (value ?? {}) as Partial<Paginated<T>>
  return {
    items,
    total: typeof v.total === 'number' ? v.total : items.length,
    limit: typeof v.limit === 'number' ? v.limit : items.length,
    offset: typeof v.offset === 'number' ? v.offset : 0,
    hasMore: v.hasMore === true,
    nextCursor: typeof v.nextCursor === 'string' ? v.nextCursor : undefined,
    prevCursor: typeof v.prevCursor === 'string' ? v.prevCursor : undefined,
  }
}

/** Cursor-paginated page. */
export function toCursorPage<T = any>(value: unknown): CursorPaginated<T> {
  const v = (value ?? {}) as Partial<CursorPaginated<T>>
  return {
    items: toArray<T>(value),
    nextCursor: typeof v.nextCursor === 'string' ? v.nextCursor : undefined,
    hasMore: v.hasMore === true,
  }
}

/** A single object, or `undefined` when the body is empty, null, or not an object. */
export function toObject<T = any>(value: unknown): T | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as T)
    : undefined
}
