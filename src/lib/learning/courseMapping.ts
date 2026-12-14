import type { Course } from '@/types/learning'

/** A course as the API returns it (GET /learning/courses and /learning/courses/:id). */
export interface ApiCourse {
  id: string
  title: string
  description?: string | null
  category?: string | null
  number?: number | null
  status?: string
  language?: string | null
  minTier?: string | null
  currency?: string | null
  priceMinorUnits?: number | null
  pointsPrice?: number | null
  certificateEnabled?: boolean | null
  durationMinutes?: number | null
  totalDurationMinutes?: number | null
  totalLessons?: number | null
  totalModules?: number | null
  instructorName?: string | null
  instructorAvatarUrl?: string | null
  thumbnailUrl?: string | null
  requirements?: string[] | null
  whatYoullLearn?: string[] | null
  publishedAt?: string | null
  createdAt?: string
  updatedAt?: string
  createdById?: string
}

/** "2h 30m", "2h", "45 min". Empty when there is no duration. */
export function formatCourseDuration(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return ''
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h && m) return `${h}h ${m}m`
  if (h) return `${h}h`
  return `${m} min`
}

/**
 * Price line for a course card. Money is in minor units (kobo for NGN), so it is divided by 100.
 * Points are shown as points. Free when neither is set.
 */
export function formatCoursePrice(course: ApiCourse): string {
  if (course.priceMinorUnits && course.priceMinorUnits > 0) {
    const currency = course.currency || 'NGN'
    try {
      return new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
      }).format(course.priceMinorUnits / 100)
    } catch {
      return `${currency} ${(course.priceMinorUnits / 100).toLocaleString()}`
    }
  }
  if (course.pointsPrice && course.pointsPrice > 0) {
    return `${course.pointsPrice.toLocaleString()} pts`
  }
  return 'Free'
}

/**
 * Maps the API course onto the Course shape the screens use, keeping every
 * API field so no detail is lost. Old names (instructor, lessonCount, duration,
 * coverUrl) are filled from the new ones.
 */
export function toCourse(raw: ApiCourse): Course {
  const totalMinutes = raw.totalDurationMinutes ?? raw.durationMinutes ?? 0
  return {
    ...raw,
    id: raw.id,
    title: raw.title,
    slug: raw.id,
    description: raw.description ?? '',
    category: raw.category ?? '',
    instructor: raw.instructorName ?? '',
    instructorAvatarUrl: raw.instructorAvatarUrl ?? null,
    lessonCount: raw.totalLessons ?? 0,
    duration: formatCourseDuration(totalMinutes),
    coverUrl: raw.thumbnailUrl ?? undefined,
    publishedAt: raw.publishedAt ? new Date(raw.publishedAt) : undefined,
    createdAt: raw.createdAt ? new Date(raw.createdAt) : new Date(0),
    updatedAt: raw.updatedAt ? new Date(raw.updatedAt) : new Date(0),
    priceLabel: formatCoursePrice(raw),
  }
}
