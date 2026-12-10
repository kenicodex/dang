import { toArray, toCursorPage, toPage } from '../normalize'

describe('list normalizers', () => {
  it('returns [] for undefined, null, or unexpected shapes', () => {
    expect(toArray(undefined)).toEqual([])
    expect(toArray(null)).toEqual([])
    expect(toArray({ data: 'nope' })).toEqual([])
    expect(toArray('text')).toEqual([])
  })

  it('accepts a bare array or an { items } envelope', () => {
    expect(toArray([1, 2])).toEqual([1, 2])
    expect(toArray({ items: [3] })).toEqual([3])
  })

  it('builds a complete offset page from partial data', () => {
    expect(toPage(undefined)).toMatchObject({
      items: [],
      total: 0,
      hasMore: false,
      offset: 0,
    })
    expect(toPage({ items: [1, 2], total: 9, hasMore: true })).toMatchObject({
      items: [1, 2],
      total: 9,
      hasMore: true,
    })
  })

  it('builds a cursor page from partial data', () => {
    expect(toCursorPage(undefined)).toEqual({
      items: [],
      nextCursor: undefined,
      hasMore: false,
    })
    expect(
      toCursorPage({ items: [1], nextCursor: 'c2', hasMore: true }),
    ).toEqual({ items: [1], nextCursor: 'c2', hasMore: true })
  })
})
