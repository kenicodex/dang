// Member /users endpoints not covered elsewhere. The spec publishes no response
// schemas for most of these, so the response types are guesses from the endpoint
// descriptions. Verify them against real responses before relying on them.

export type MemberLanguage = 'en' | 'fr' | 'yo' | 'ig' | 'ha' | 'pcm'
export type CheckInReminder = 'DAILY' | 'WEEKLY' | 'OFF'
export type ProfileVisibility = 'ALL_MEMBERS' | 'FOLLOWERS'
export type WhoCanMessage = 'EVERYONE' | 'PEOPLE_I_FOLLOW' | 'NOBODY'

/** GET/PATCH /users/me/settings. The PATCH body is the same shape, partial. */
export interface MemberSettings {
  language: MemberLanguage
  checkInReminder: CheckInReminder
  profileVisibility: ProfileVisibility
  showOnlineStatus: boolean
  readReceipts: boolean
  whoCanMessage: WhoCanMessage
}

export type UpdateMemberSettingsInput = Partial<MemberSettings>

export interface SetLocationInput {
  latitude: number
  longitude: number
}

export interface LocationSharing {
  sharing: boolean
  [key: string]: unknown
}

export interface NearbyParams {
  radiusKm?: number
  interest?: string[]
  limit?: number
  offset?: number
}

export interface TipsState {
  enabled: boolean
  seenKeys: string[]
}

export interface SeenTipsInput {
  keys: string[]
}

export interface ProfileCompleteness {
  percent: number
  missing: string[]
}

export interface HistoryCounts {
  saved: number
  liked: number
  watched: number
  inProgressLessons: number
}

export type DataExportFormat = 'json' | 'csv'

export interface RequestDataExportInput {
  categories?: string[]
  format?: DataExportFormat
}

export interface DataExportSummary {
  id: string
  status?: string
  [key: string]: unknown
}

export interface MemberReportInput {
  reason: string
  comment?: string
}
