export interface CourseListItem {
  id: string
  title: string
  instructor: string
  coverUrl: string
  lessonCount: number
  duration: string
  category: string
  progress?: number
}

export interface FeaturedCourse extends Omit<CourseListItem, 'coverUrl'> {
  certificate?: boolean
}

export const CATEGORIES = [
  'All',
  'Finances',
  'Business',
  'Networking',
  'Social',
]
export const MY_COURSES_FILTERS = ['All', 'Ongoing', 'Completed']
