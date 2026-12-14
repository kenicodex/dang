import { toArray, toCursorPage, toObject } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { CursorPaginated } from '@/api/services/posts.service'
import type { Course, Lesson, LiveSession, Replay } from '@/types/learning'
import { toCourse, type ApiCourse } from '@/lib/learning/courseMapping'
import type { BuyCourseInput } from '@/types/payments'

export interface CourseListParams {
  category?: string
  q?: string
}

export type EnrollmentStatus = 'ongoing' | 'completed'

export interface Enrollment {
  id: string
  courseId?: string
  progress?: number
  [key: string]: unknown
}

/** Shapes not published in the spec. Fields are guesses. */
/** Question as the member sees it, without answers. Field names follow ModuleQuizDto in the spec. */
export interface QuizQuestion {
  id: string
  prompt: string
  options: string[]
  [key: string]: unknown
}

export interface Quiz {
  title?: string
  passMark?: number
  questions: QuizQuestion[]
  attempts?: unknown[]
  [key: string]: unknown
}

export interface QuizAttemptResult {
  score?: number
  passed?: boolean
  [key: string]: unknown
}

/** Paid with points: enrolled at once. Paid with money: open checkoutUrl to pay. */
export interface BuyCourseResult {
  checkoutUrl?: string
  [key: string]: unknown
}

export interface Certificate {
  id: string
  courseTitle?: string
  verifyCode?: string
  issuedAt?: string
  [key: string]: unknown
}

export interface CertificateVerification {
  valid: boolean
  [key: string]: unknown
}

export interface LiveStatus {
  state: 'WAITING' | 'LIVE' | 'ENDED'
  [key: string]: unknown
}

export interface LearningService {
  listCourses: (params?: CourseListParams) => Promise<Course[]>
  getCourse: (id: string) => Promise<Course | undefined>
  getLesson: (id: string) => Promise<Lesson | undefined>
  saveLessonPosition: (id: string, positionSeconds: number) => Promise<void>
  listContinueWatching: () => Promise<Lesson[]>
  listWatched: (params?: {
    cursor?: string
    limit?: number
  }) => Promise<CursorPaginated<Lesson>>
  enrollInCourse: (id: string) => Promise<void>
  buyCourse: (id: string, input: BuyCourseInput) => Promise<BuyCourseResult>
  listEnrollments: (status?: EnrollmentStatus) => Promise<Enrollment[]>
  completeLesson: (enrollmentId: string, lessonId: string) => Promise<void>
  getQuiz: (moduleId: string) => Promise<Quiz>
  submitQuizAttempt: (
    moduleId: string,
    answers: number[],
  ) => Promise<QuizAttemptResult>
  listCertificates: () => Promise<Certificate[]>
  getCertificate: (id: string) => Promise<Certificate>
  verifyCertificate: (code: string) => Promise<CertificateVerification>
  getLiveStatus: (lessonId: string) => Promise<LiveStatus>
  joinLive: (
    lessonId: string,
  ) => Promise<{ joinUrl?: string; [key: string]: unknown }>
  getReplay: (lessonId: string) => Promise<Replay>
}

export function createLearningService(
  client: ApiClientInterface = apiClient,
): LearningService {
  return {
    listCourses: (params) =>
      client
        .get('/learning/courses', params as any)
        .then((v) => toArray<ApiCourse>(v).map(toCourse)),
    getCourse: (id) =>
      client.get(`/learning/courses/${id}`).then((v) => {
        const raw = toObject<ApiCourse>(v)
        return raw ? toCourse(raw) : undefined
      }),
    getLesson: (id) =>
      client.get(`/learning/lessons/${id}`).then((v) => toObject<Lesson>(v)),
    saveLessonPosition: (id, positionSeconds) =>
      client.post(`/learning/lessons/${id}/position`, { positionSeconds }),
    listContinueWatching: () =>
      client.get('/learning/continue-watching').then((v) => toArray<Lesson>(v)),
    listWatched: (params) =>
      client
        .get('/learning/watched', params as any)
        .then((v) => toCursorPage<Lesson>(v)),
    enrollInCourse: (id) => client.post(`/learning/courses/${id}/enroll`),
    buyCourse: (id, input) =>
      client.post<BuyCourseResult>(`/learning/courses/${id}/buy`, input),
    listEnrollments: (status) =>
      client
        .get('/learning/enrollments/me', status ? { status } : undefined)
        .then((v) => toArray<Enrollment>(v)),
    completeLesson: (enrollmentId, lessonId) =>
      client.post(
        `/learning/enrollments/${enrollmentId}/lessons/${lessonId}/complete`,
      ),
    getQuiz: (moduleId) => client.get(`/learning/modules/${moduleId}/quiz`),
    submitQuizAttempt: (moduleId, answers) =>
      client.post(`/learning/modules/${moduleId}/quiz/attempts`, { answers }),
    listCertificates: () =>
      client
        .get('/learning/certificates/me')
        .then((v) => toArray<Certificate>(v)),
    getCertificate: (id) => client.get(`/learning/certificates/${id}`),
    verifyCertificate: (code) =>
      client.get(`/learning/certificates/verify/${code}`),
    getLiveStatus: (lessonId) =>
      client.get(`/learning/lessons/${lessonId}/live`),
    joinLive: (lessonId) =>
      client.post(`/learning/lessons/${lessonId}/live/join`),
    getReplay: (lessonId) => client.get(`/learning/lessons/${lessonId}/replay`),
  }
}

export const learningApi: LearningService = createLearningService()
export type { LiveSession }
