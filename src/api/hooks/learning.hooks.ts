import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  learningApi,
  type CourseListParams,
  type EnrollmentStatus,
} from '@/api/services/learning.service'
import type { BuyCourseInput } from '@/types/payments'

export const learningKeys = {
  all: ['learning'] as const,
  courses: (params?: CourseListParams) =>
    [...learningKeys.all, 'courses', params ?? {}] as const,
  course: (id: string) => [...learningKeys.all, 'course', id] as const,
  lesson: (id: string) => [...learningKeys.all, 'lesson', id] as const,
  live: (lessonId: string) => [...learningKeys.all, 'live', lessonId] as const,
  replay: (lessonId: string) =>
    [...learningKeys.all, 'replay', lessonId] as const,
  continueWatching: () => [...learningKeys.all, 'continue-watching'] as const,
  watched: () => [...learningKeys.all, 'watched'] as const,
  enrollments: (status?: EnrollmentStatus) =>
    [...learningKeys.all, 'enrollments', status ?? 'all'] as const,
  quiz: (moduleId: string) => [...learningKeys.all, 'quiz', moduleId] as const,
  certificates: () => [...learningKeys.all, 'certificates'] as const,
  certificate: (id: string) =>
    [...learningKeys.all, 'certificate', id] as const,
}

export function useCourses(params?: CourseListParams) {
  return useQuery({
    queryKey: learningKeys.courses(params),
    queryFn: () => learningApi.listCourses(params),
  })
}

export function useCourse(id: string) {
  return useQuery({
    queryKey: learningKeys.course(id),
    queryFn: () => learningApi.getCourse(id),
    enabled: id.length > 0,
  })
}

export function useLesson(id: string) {
  return useQuery({
    queryKey: learningKeys.lesson(id),
    queryFn: () => learningApi.getLesson(id),
    enabled: id.length > 0,
  })
}

export function useLiveStatus(lessonId: string) {
  return useQuery({
    queryKey: learningKeys.live(lessonId),
    queryFn: () => learningApi.getLiveStatus(lessonId),
    enabled: lessonId.length > 0,
    refetchInterval: 30_000,
  })
}

export function useReplay(lessonId: string, enabled = true) {
  return useQuery({
    queryKey: learningKeys.replay(lessonId),
    queryFn: () => learningApi.getReplay(lessonId),
    enabled: enabled && lessonId.length > 0,
  })
}

export function useContinueWatching() {
  return useQuery({
    queryKey: learningKeys.continueWatching(),
    queryFn: () => learningApi.listContinueWatching(),
  })
}

export function useWatchedLessons() {
  return useQuery({
    queryKey: learningKeys.watched(),
    queryFn: () => learningApi.listWatched(),
  })
}

export function useEnrollments(status?: EnrollmentStatus) {
  return useQuery({
    queryKey: learningKeys.enrollments(status),
    queryFn: () => learningApi.listEnrollments(status),
  })
}

export function useQuiz(moduleId: string) {
  return useQuery({
    queryKey: learningKeys.quiz(moduleId),
    queryFn: () => learningApi.getQuiz(moduleId),
    enabled: moduleId.length > 0,
  })
}

export function useCertificates() {
  return useQuery({
    queryKey: learningKeys.certificates(),
    queryFn: () => learningApi.listCertificates(),
  })
}

export function useCertificate(id: string) {
  return useQuery({
    queryKey: learningKeys.certificate(id),
    queryFn: () => learningApi.getCertificate(id),
    enabled: id.length > 0,
  })
}

export function useEnrollInCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (courseId: string) => learningApi.enrollInCourse(courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: learningKeys.all })
    },
  })
}

export function useBuyCourse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      courseId,
      input,
    }: {
      courseId: string
      input: BuyCourseInput
    }) =>
      learningApi.buyCourse(courseId, input).then((result) => {
        // DEBUG: payment initiation response
        console.log('[DEBUG] buyCourse response', { courseId, input, result })
        return result
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: learningKeys.all })
    },
  })
}

export function useCompleteLesson() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      enrollmentId,
      lessonId,
    }: {
      enrollmentId: string
      lessonId: string
    }) => learningApi.completeLesson(enrollmentId, lessonId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: learningKeys.all })
    },
  })
}

export function useSaveLessonPosition() {
  return useMutation({
    mutationFn: ({
      lessonId,
      positionSeconds,
    }: {
      lessonId: string
      positionSeconds: number
    }) => learningApi.saveLessonPosition(lessonId, positionSeconds),
  })
}

export function useSubmitQuizAttempt() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      moduleId,
      answers,
    }: {
      moduleId: string
      answers: number[]
    }) => learningApi.submitQuizAttempt(moduleId, answers),
    onSuccess: (_data, { moduleId }) => {
      queryClient.invalidateQueries({ queryKey: learningKeys.quiz(moduleId) })
    },
  })
}

export function useVerifyCertificate(code: string, enabled = true) {
  return useQuery({
    queryKey: [...learningKeys.all, 'verify', code] as const,
    queryFn: () => learningApi.verifyCertificate(code),
    enabled: enabled && code.length > 0,
  })
}

export function useJoinLive() {
  return useMutation({
    mutationFn: (lessonId: string) => learningApi.joinLive(lessonId),
  })
}
