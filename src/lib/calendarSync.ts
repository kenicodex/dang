import type { ExpoCalendar, PermissionResponse } from 'expo-calendar'

/**
 * expo-calendar is a native module. Load it on demand, so a build that was made
 * before the module was added (or a dev client without it) returns "failed"
 * instead of crashing the screen that imports this file.
 */
function loadCalendarModule(): typeof import('expo-calendar') | null {
  try {
    return require('expo-calendar') as typeof import('expo-calendar')
  } catch {
    return null
  }
}

/** Fields read from the server's .ics file for one event. */
export interface IcsEvent {
  title: string
  startDate: Date
  endDate: Date
  location?: string
  notes?: string
  timeZone?: string
}

/** Unfold RFC 5545 continuation lines and split into `NAME;PARAMS:VALUE` lines. */
function unfold(ics: string): string[] {
  return ics
    .replace(/\r\n[ \t]/g, '')
    .replace(/\n[ \t]/g, '')
    .split(/\r?\n/)
    .filter(Boolean)
}

function unescapeText(value: string): string {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
}

/** Offset (ms) of a named time zone from UTC at the given instant. */
function zoneOffsetMs(timeZone: string, at: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(at))
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0)
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  )
  return asUtc - Math.floor(at / 1000) * 1000
}

/**
 * Parse an ICS date-time value into a real instant.
 * - `...Z` is UTC.
 * - `TZID=` is converted from that zone.
 * - Otherwise (floating or all-day) it is read as device-local time.
 */
function parseIcsDate(value: string, tzid?: string): Date {
  const m = value.match(
    /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?)?(Z)?$/,
  )
  if (!m) return new Date(NaN)
  const [, y, mo, d, h = '0', mi = '0', s = '0', utc] = m
  const parts = [
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(s),
  ] as const
  if (utc) return new Date(Date.UTC(...parts))
  if (tzid) {
    try {
      const guess = Date.UTC(...parts)
      return new Date(guess - zoneOffsetMs(tzid, guess))
    } catch {
      // Unknown zone on this device: fall through to device-local time.
    }
  }
  return new Date(...parts)
}

/** Read the first VEVENT from a server .ics file. Returns null if it cannot be read. */
export function parseIcsEvent(ics: string): IcsEvent | null {
  const lines = unfold(ics)
  const start = lines.indexOf('BEGIN:VEVENT')
  const end = lines.indexOf('END:VEVENT')
  if (start === -1 || end === -1 || end < start) return null

  const props = new Map<string, { value: string; tzid?: string }>()
  for (const line of lines.slice(start + 1, end)) {
    const colon = line.indexOf(':')
    if (colon === -1) continue
    const [name, ...params] = line.slice(0, colon).split(';')
    const tzParam = params.find((p) => p.startsWith('TZID='))
    props.set(name.toUpperCase(), {
      value: line.slice(colon + 1),
      tzid: tzParam?.slice(5),
    })
  }

  const dtStart = props.get('DTSTART')
  if (!dtStart) return null
  const startDate = parseIcsDate(dtStart.value, dtStart.tzid)
  if (Number.isNaN(startDate.getTime())) return null

  const dtEnd = props.get('DTEND')
  const endDate = dtEnd
    ? parseIcsDate(dtEnd.value, dtEnd.tzid)
    : new Date(startDate.getTime() + 60 * 60 * 1000)

  return {
    title: unescapeText(props.get('SUMMARY')?.value ?? ''),
    startDate,
    endDate: Number.isNaN(endDate.getTime()) ? startDate : endDate,
    location: props.get('LOCATION')?.value
      ? unescapeText(props.get('LOCATION')!.value)
      : undefined,
    notes: props.get('DESCRIPTION')?.value
      ? unescapeText(props.get('DESCRIPTION')!.value)
      : undefined,
    timeZone: dtStart.tzid,
  }
}

export type CalendarSyncResult = 'added' | 'denied' | 'no-calendar' | 'failed'

/**
 * Put an event into the device's default writable calendar, using the
 * date, time and location from the server's .ics file.
 */
export async function addIcsEventToCalendar(
  ics: string,
  fallbackTitle: string,
): Promise<CalendarSyncResult> {
  try {
    const parsed = parseIcsEvent(ics)
    if (!parsed) return 'failed'

    const Calendar = loadCalendarModule()
    if (!Calendar) return 'failed'

    const permission: PermissionResponse =
      await Calendar.requestCalendarPermissions()
    if (!permission.granted) return 'denied'

    const calendars = await Calendar.getCalendars()
    const target: ExpoCalendar | undefined = calendars.find(
      (c) => c.allowsModifications,
    )
    if (!target) return 'no-calendar'

    await target.createEvent({
      title: parsed.title || fallbackTitle,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      location: parsed.location,
      notes: parsed.notes,
      timeZone: parsed.timeZone,
    })
    return 'added'
  } catch {
    return 'failed'
  }
}
