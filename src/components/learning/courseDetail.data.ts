import type { Course } from '@/types/learning'

export type ContentBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'list'; items: string[] }

export interface CourseResource {
  id: string
  label: string
}

export interface CourseLesson {
  id: string
  title: string
  duration: string
  coverUrl?: string
  content?: ContentBlock[]
  resources?: CourseResource[]
}

export interface CourseModule {
  id: string
  title: string
  lessonCount: number
  lessons: CourseLesson[]
}

export interface CourseDetail {
  id: string
  title: string
  category: string
  coverUrl: string
  instructor: string
  instructorAvatarUrl: string
  description: string
  moduleCount: number
  lessonCount: number
  duration: string
  studentsCount: number
  whatYouLearn: string[]
  requirements: string[]
  hasCertificate: boolean
  modules: CourseModule[]
  /** Price from the course-details response. Free when isFree is true or no price is set. */
  isFree?: boolean
  priceMinorUnits?: number
  pointsPrice?: number
  currency?: string
}

/**
 * What GET /learning/courses/{id} may return beyond the list item. The response schema is
 * not published, so every field here is optional and read only when present.
 */
export interface CourseDetailApi {
  whatYoullLearn?: string[] | string
  requirements?: string[] | string
  durationMinutes?: number
  certificateEnabled?: boolean
  isFree?: boolean
  priceMinorUnits?: number
  pointsPrice?: number
  currency?: string
  modules?: {
    id: string
    title: string
    lessons?: {
      id: string
      title: string
      durationMinutes?: number
      content?: string
      resources?: { id?: string; fileUrl?: string; title?: string }[]
    }[]
  }[]
}

export interface LessonContext {
  course: CourseDetail
  module: CourseModule
  lesson: CourseLesson
  index: number
  totalLessons: number
  prevLesson?: CourseLesson
  nextLesson?: CourseLesson
}

export function countCourseLessons(course: CourseDetail) {
  return course.modules.reduce((sum, module) => sum + module.lessons.length, 0)
}

function asList(value: string[] | string | undefined): string[] {
  if (Array.isArray(value)) return value
  return value ? value.split('\n').filter((line) => line.trim().length > 0) : []
}

/** Builds the detail shape from the list item plus the course-details response. */
export function toCourseDetail(
  course: Course,
  detail?: CourseDetailApi,
): CourseDetail {
  const modules: CourseModule[] = (detail?.modules ?? []).map((m) => {
    const lessons = (m.lessons ?? []).map<CourseLesson>((l) => ({
      id: l.id,
      title: l.title,
      duration: l.durationMinutes ? `${l.durationMinutes} min` : '',
      content: l.content ? [{ type: 'paragraph', text: l.content }] : undefined,
      resources: (l.resources ?? []).map((r, i) => ({
        id: r.id ?? r.fileUrl ?? `${l.id}-${i}`,
        label: r.title ?? r.fileUrl ?? 'Resource',
      })),
    }))
    return { id: m.id, title: m.title, lessonCount: lessons.length, lessons }
  })
  const lessonCount = modules.reduce((sum, m) => sum + m.lessonCount, 0)
  return {
    id: course.id,
    title: course.title,
    category: course.category,
    coverUrl: course.coverUrl ?? '',
    instructor: course.instructor,
    instructorAvatarUrl: '',
    description: course.description,
    moduleCount: modules.length,
    lessonCount: lessonCount || course.lessonCount,
    duration: detail?.durationMinutes
      ? `${detail.durationMinutes} min`
      : course.duration,
    studentsCount: 0,
    whatYouLearn: asList(detail?.whatYoullLearn),
    requirements: asList(detail?.requirements),
    hasCertificate: detail?.certificateEnabled === true,
    modules,
    isFree: detail?.isFree,
    priceMinorUnits: detail?.priceMinorUnits,
    pointsPrice: detail?.pointsPrice,
    currency: detail?.currency,
  }
}

/** No API endpoint yet for lesson content. */
/** Finds a lesson inside a loaded course and the neighbours used by the prev/next bar. */
export function buildLessonContext(
  course: CourseDetail,
  lessonId: string,
): LessonContext | undefined {
  const flat = course.modules.flatMap((module) =>
    module.lessons.map((lesson) => ({ module, lesson })),
  )
  const index = flat.findIndex((entry) => entry.lesson.id === lessonId)
  if (index < 0) return undefined
  const current = flat[index]
  return {
    course,
    module: current.module,
    lesson: current.lesson,
    index,
    totalLessons: flat.length,
    prevLesson: flat[index - 1]?.lesson,
    nextLesson: flat[index + 1]?.lesson,
  }
}
