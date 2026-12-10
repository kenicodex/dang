import { getCourseDetail } from '../courseDetail.data'

describe('getCourseDetail', () => {
  it('returns undefined for a missing id', () => {
    expect(getCourseDetail(undefined)).toBeUndefined()
    expect(getCourseDetail('does-not-exist')).toBeUndefined()
  })

  it('does not return inherited Object properties', () => {
    expect(getCourseDetail('constructor')).toBeUndefined()
    expect(getCourseDetail('__proto__')).toBeUndefined()
    expect(getCourseDetail('toString')).toBeUndefined()
  })
})
