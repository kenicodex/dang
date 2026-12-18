import type { Auditable } from './common'
import type { SubscriptionTier } from './subscriptions'
import type { MemberProfile } from './members'

export type EventType =
  'meetup' | 'workshop' | 'webinar' | 'retreat' | 'live-room' | 'conference'

export interface EventAgendaItem {
  /** Display time, for example "9:30 AM". */
  time: string
  endTime?: string | null
  title: string
  description?: string | null
}

export interface EventSpeaker {
  id?: string
  name: string
  role?: string | null
  /** Keynote, Panelist, Host, Co-host, Moderator… */
  type?: string | null
  company?: string | null
  avatarUrl?: string | null
  order?: number
}

export interface EventFAQ {
  question: string
  answer: string
}

/** The viewer's ticket for an event (GET /events, myTicket). Status values are not in the spec. */
export interface EventTicket {
  id: string
  eventId: string
  userId?: string
  fullName?: string
  email?: string
  dietaryOption?: string | null
  status: string
  paymentId?: string | null
  ticketCode?: string
  checkedInAt?: string | null
  [key: string]: unknown
}

export interface EventWaitlist {
  waiting: number
  mine: { id?: string; position?: number; [key: string]: unknown } | null
}

export interface EventParticipant {
  id: string
  name: string
  initials: string
  color: string
  avatarUrl?: string
  isHost?: boolean
}

/** An event as returned by GET /events. Dates are ISO strings; money is in minor units (kobo for NGN). */
export interface Event {
  id: string
  title: string
  slug?: string
  description?: string | null
  /** Primary event image. */
  imageUrl?: string | null
  type: string
  status: string
  category?: string | null
  tags?: string[]
  startsAt: string
  endsAt?: string | null
  /** IANA zone, for example Africa/Lagos. Used to show times as the host set them. */
  timezone?: string | null
  durationMinutes?: number | null
  locationType: 'VIRTUAL' | 'IN_PERSON' | 'HYBRID' | string
  address?: string | null
  platformUrl?: string | null
  capacity?: number | null
  /** null means no seat limit. */
  seatsRemaining?: number | null
  priceMinorUnits?: number | null
  processingFeeMinorUnits?: number | null
  currency?: string | null
  minTier?: string | null
  organizerName?: string | null
  organizerContact?: string | null
  spaceId?: string | null
  hostId?: string | null
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
  /** Viewer-specific and summary fields, sent only on some endpoints. */
  rsvpStatus?: 'yes' | 'no' | 'maybe' | 'unanswered'
  attendeeCount?: number
  waitlistCount?: number
  isFeatured?: boolean
  recordingAvailable?: boolean
  host?: string
  tierId?: string
  agendaItems?: EventAgendaItem[]
  speakers?: EventSpeaker[]
  faqs?: EventFAQ[]
  whatToBring?: string[]
  isSaved?: boolean
  hasLiveRoom?: boolean
  recordingUrl?: string | null
  myTicket?: EventTicket | null
  waitlist?: EventWaitlist
  goingLabel?: string
  parkingLabel?: string
  transitLabel?: string
  venuePhotos?: string[]
  organizerPhone?: string
  emergencyContactName?: string
  emergencyContactPhone?: string
  participants?: EventParticipant[]
}

export interface EventRSVP extends Auditable {
  eventId: string
  memberId: string
  status: 'yes' | 'no' | 'maybe'
  plusOnes: number
  dietaryRequirements?: string
  accessibilityNeeds?: string
  waitlistPosition?: number
  rsvpAt: Date
}

export interface LiveRoomParticipant {
  participantId: string
  profile?: Pick<MemberProfile, 'id' | 'displayName' | 'avatarUrl'>
  isHost: boolean
  isMuted: boolean
  isVideoOn: boolean
  isHandRaised: boolean
  joinedAt: Date
  role: 'host' | 'panelist' | 'attendee'
}

export interface LiveRoomState {
  eventId: string
  isLive: boolean
  isRecording: boolean
  startedAt?: Date
  participantCount: number
  participants: LiveRoomParticipant[]
  roomToken?: string
  chatEnabled: boolean
  qaEnabled: boolean
}

export interface EventRecording extends Auditable {
  id: string
  eventId: string
  title: string
  duration: string
  playbackUrl: string
  thumbnailUrl?: string
  transcriptUrl?: string
  isAccessible: boolean
  restrictedTierId?: SubscriptionTier['id']
  viewCount: number
  recordedAt: Date
}
