import { toRequestStatus, toSupportRequest } from '../tickets'

describe('toRequestStatus', () => {
  it('maps every API ticket status to the UI status', () => {
    expect(toRequestStatus('IN_PROGRESS')).toBe('in_progress')
    expect(toRequestStatus('REQUIRES_ACTION')).toBe('requires_action')
    expect(toRequestStatus('RESOLVED')).toBe('resolved')
    expect(toRequestStatus('NOT_RESOLVED')).toBe('not_resolved')
  })
})

describe('toSupportRequest', () => {
  it('falls back to the start of the body when there is no subject', () => {
    const request = toSupportRequest({
      id: 't1',
      status: 'IN_PROGRESS',
      body: 'My payment did not go through, please help me with it today',
    })
    expect(request.subject.startsWith('My payment did not go through')).toBe(
      true,
    )
    expect(request.message).toContain('payment')
    expect(request.messages).toEqual([])
  })

  it('maps support replies as fromSupport', () => {
    const request = toSupportRequest({
      id: 't2',
      status: 'REQUIRES_ACTION',
      subject: 'Login',
      body: 'Cannot log in',
      messages: [
        { id: 'm1', body: 'Can you confirm your email?', isFromSupport: true },
        { id: 'm2', body: 'Yes it is correct' },
      ],
    })
    expect(request.status).toBe('requires_action')
    expect(request.subject).toBe('Login')
    expect(request.messages.map((m) => m.fromSupport)).toEqual([true, false])
  })
})
