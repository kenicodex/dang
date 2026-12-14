import {
  formatCourseDuration,
  formatCoursePrice,
  toCourse,
  type ApiCourse,
} from '../courseMapping'

const base: ApiCourse = {
  id: 'c1',
  title: 'Money Basics',
  description: 'Budgets',
  category: 'Finance',
  currency: 'NGN',
  priceMinorUnits: null,
  pointsPrice: null,
  durationMinutes: 150,
  totalDurationMinutes: 120,
  totalLessons: 4,
  totalModules: 2,
  instructorName: 'Kemi Adeyemi',
  thumbnailUrl: null,
  whatYoullLearn: ['Build a budget'],
  requirements: ['None'],
}

describe('formatCourseDuration', () => {
  it('formats hours and minutes', () => {
    expect(formatCourseDuration(150)).toBe('2h 30m')
    expect(formatCourseDuration(120)).toBe('2h')
    expect(formatCourseDuration(45)).toBe('45 min')
    expect(formatCourseDuration(0)).toBe('')
    expect(formatCourseDuration(null)).toBe('')
  })
})

describe('formatCoursePrice', () => {
  it('shows free when there is no price', () => {
    expect(formatCoursePrice(base)).toBe('Free')
  })
  it('shows points when only points are set', () => {
    expect(formatCoursePrice({ ...base, pointsPrice: 2000 })).toBe('2,000 pts')
  })
  it('shows money from minor units', () => {
    expect(formatCoursePrice({ ...base, priceMinorUnits: 1000000 })).toContain(
      '10,000',
    )
  })
})

describe('toCourse', () => {
  it('maps API names onto the screen names and keeps the new fields', () => {
    const course = toCourse(base)
    expect(course.instructor).toBe('Kemi Adeyemi')
    expect(course.lessonCount).toBe(4)
    expect(course.duration).toBe('2h')
    expect(course.category).toBe('Finance')
    expect(course.coverUrl).toBeUndefined()
    expect(course.whatYoullLearn).toEqual(['Build a budget'])
    expect(course.totalModules).toBe(2)
    expect(course.priceLabel).toBe('Free')
  })
})
