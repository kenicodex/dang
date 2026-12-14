export interface CourseListItem {
  id: string
  title: string
  instructor: string
  coverUrl: string
  lessonCount: number
  duration: string
  category: string
  progress?: number
  totalModules?: number | null
  priceLabel?: string
  certificateEnabled?: boolean | null
  language?: string | null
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
