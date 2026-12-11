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

/** Builds the detail shape from a list item. No API endpoint yet for modules, outcomes or requirements. */
export function toCourseDetail(course: Course): CourseDetail {
  return {
    id: course.id,
    title: course.title,
    category: course.category,
    coverUrl: course.coverUrl ?? '',
    instructor: course.instructor,
    instructorAvatarUrl: '',
    description: course.description,
    moduleCount: 0,
    lessonCount: course.lessonCount,
    duration: course.duration,
    studentsCount: 0,
    whatYouLearn: [],
    requirements: [],
    hasCertificate: false,
    modules: [],
  }
}

/** No API endpoint yet for lesson content. */
export function findLessonContext(
  _courseId?: string,
  _lessonId?: string,
): LessonContext | undefined {
  return undefined
}
