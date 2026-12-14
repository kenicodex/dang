import { parseIcsEvent } from '../calendarSync'

const ICS = [
  'BEGIN:VCALENDAR',
  'BEGIN:VEVENT',
  'SUMMARY:Dang Meetup\\, Lagos',
  'DTSTART:20261215T170000Z',
  'DTEND:20261215T180000Z',
  'LOCATION:Eko Hotel\\nVictoria Island',
  'DESCRIPTION:Bring a friend',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n')

describe('parseIcsEvent', () => {
  it('reads title, UTC start/end, location and notes', () => {
    const e = parseIcsEvent(ICS)
    expect(e?.title).toBe('Dang Meetup, Lagos')
    expect(e?.startDate.toISOString()).toBe('2026-12-15T17:00:00.000Z')
    expect(e?.endDate.toISOString()).toBe('2026-12-15T18:00:00.000Z')
    expect(e?.location).toBe('Eko Hotel\nVictoria Island')
    expect(e?.notes).toBe('Bring a friend')
  })

  it('unfolds continuation lines', () => {
    const folded = ICS.replace('LOCATION:Eko Hotel', 'LOCATION:Eko\r\n  Hotel')
    expect(parseIcsEvent(folded)?.location).toBe('Eko Hotel\nVictoria Island')
  })

  it('returns null without a VEVENT or DTSTART', () => {
    expect(parseIcsEvent('BEGIN:VCALENDAR\r\nEND:VCALENDAR')).toBeNull()
  })
})
