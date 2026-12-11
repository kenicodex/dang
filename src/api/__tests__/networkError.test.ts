import axios, { AxiosError } from 'axios'

import {
  OFFLINE_MESSAGE,
  TIMEOUT_MESSAGE,
  describeNetworkError,
} from '../networkError'

describe('describeNetworkError', () => {
  it('reports a timeout with a readable message', () => {
    const err = new AxiosError('timeout of 45000ms exceeded', 'ECONNABORTED')
    expect(describeNetworkError(err)).toBe(TIMEOUT_MESSAGE)
  })

  it('reports a dropped connection as offline', () => {
    const err = new AxiosError('Network Error', 'ERR_NETWORK')
    expect(describeNetworkError(err)).toBe(OFFLINE_MESSAGE)
  })

  it('ignores errors that have an HTTP response or are not Axios errors', () => {
    const withResponse = new AxiosError(
      'bad',
      'ERR_BAD_RESPONSE',
      undefined,
      undefined,
      {
        status: 500,
        data: {},
      } as never,
    )
    expect(describeNetworkError(withResponse)).toBeNull()
    expect(describeNetworkError(new Error('boom'))).toBeNull()
    expect(axios.isAxiosError(new Error('x'))).toBe(false)
  })
})
