import { toArray, toObject, toPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { AuthApiProfile, AuthApiUser } from '@/types/auth'
import type { MemberMatch, MemberProfile } from '@/types/members'
import type { Paginated, PaginationParams } from '@/types/common'
import type {
  DataExportSummary,
  HistoryCounts,
  LocationSharing,
  MemberReportInput,
  MemberSettings,
  NearbyParams,
  ProfileCompleteness,
  RequestDataExportInput,
  SeenTipsInput,
  SetLocationInput,
  TipsState,
  UpdateMemberSettingsInput,
} from '@/types/users'

export type UpdateProfileInput = Partial<
  Omit<AuthApiProfile, 'onboardingStep' | 'onboardingCompletedAt'>
> & {
  /** Id of a confirmed AVATAR upload (POST /uploads, then confirm). */
  avatarUploadId?: string
  /** Clears the stored avatar (UpdateProfileDto.removeAvatar). */
  removeAvatar?: boolean
  /** Id of a confirmed cover upload. */
  coverUploadId?: string
  /** Clears the stored cover image. */
  removeCover?: boolean
}

export interface HandleAvailability {
  available: boolean
}

export type PushPlatform = 'IOS' | 'ANDROID'

export interface RegisterPushTokenInput {
  token: string
  platform: PushPlatform
}

export interface MemberDirectoryFilters {
  city?: string
  industry?: string
  businessStage?: string
}

export type ConnectionStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED'

export interface Connection {
  id: string
  status: ConnectionStatus
  member: MemberProfile
  createdAt: string
}

export interface RespondToConnectionInput {
  id: string
  status: Extract<ConnectionStatus, 'ACCEPTED' | 'DECLINED'>
}

export interface OnboardingProgress {
  onboardingStep: string
  onboardingCompletedAt?: string
}

export interface ReportProblemInput {
  reason: string
  description: string
}

export type DataExport = Record<string, unknown>

export interface SharedGroup {
  id: string
  name: string
  type: 'space' | 'circle'
  emoji?: string
  memberCount?: number
}

export interface UsersService {
  getMe: () => Promise<AuthApiUser | undefined>
  updateProfile: (input: UpdateProfileInput) => Promise<AuthApiUser>
  deleteMe: () => Promise<void>
  checkHandleAvailability: (handle: string) => Promise<HandleAvailability>
  registerPushToken: (input: RegisterPushTokenInput) => Promise<void>
  listDirectory: (
    filters?: MemberDirectoryFilters & PaginationParams,
  ) => Promise<Paginated<MemberProfile>>
  getRecommendations: () => Promise<MemberMatch[]>
  searchMembers: (query: string) => Promise<MemberProfile[]>
  listRecentSearches: () => Promise<MemberProfile[]>
  clearRecentSearches: () => Promise<void>
  removeRecentSearch: (id: string) => Promise<void>
  sendConnectionRequest: (id: string) => Promise<void>
  respondToConnection: (input: RespondToConnectionInput) => Promise<void>
  listConnections: () => Promise<Connection[]>
  getOnboardingProgress: () => Promise<OnboardingProgress | undefined>
  advanceOnboarding: () => Promise<OnboardingProgress>
  listBlockedAccounts: () => Promise<MemberProfile[]>
  reportProblem: (input: ReportProblemInput) => Promise<void>
  exportMyData: (categories?: string[]) => Promise<DataExport>
  blockMember: (id: string) => Promise<void>
  unblockMember: (id: string) => Promise<void>
  followMember: (id: string) => Promise<void>
  unfollowMember: (id: string) => Promise<void>
  listFollowers: (id: string) => Promise<MemberProfile[]>
  listFollowing: (id: string) => Promise<MemberProfile[]>
  listGroupsInCommon: (id: string) => Promise<SharedGroup[]>
  getMemberProfile: (id: string) => Promise<MemberProfile | undefined>
  // Added from the API docs
  listInterests: () => Promise<string[]>
  getTips: () => Promise<TipsState>
  resetTips: () => Promise<void>
  markTipsSeen: (input: SeenTipsInput) => Promise<void>
  getProfileCompleteness: () => Promise<ProfileCompleteness>
  getHistoryCounts: () => Promise<HistoryCounts>
  getSettings: () => Promise<MemberSettings>
  updateSettings: (input: UpdateMemberSettingsInput) => Promise<MemberSettings>
  getLocationSharing: () => Promise<LocationSharing>
  shareLocation: (input: SetLocationInput) => Promise<void>
  stopSharingLocation: () => Promise<void>
  listNearby: (params?: NearbyParams) => Promise<MemberProfile[]>
  listDataExports: () => Promise<DataExportSummary[]>
  requestDataExport: (
    input: RequestDataExportInput,
  ) => Promise<DataExportSummary>
  getDataExport: (exportId: string) => Promise<DataExportSummary>
  reportMember: (id: string, input: MemberReportInput) => Promise<void>
  listMutuals: (
    id: string,
    params?: PaginationParams & { q?: string },
  ) => Promise<MemberProfile[]>
  listOpenSpacesIn: (id: string) => Promise<SharedGroup[]>
}

export function createUsersService(
  client: ApiClientInterface = apiClient,
): UsersService {
  return {
    getMe: () => client.get('/users/me').then((v) => toObject<AuthApiUser>(v)),
    updateProfile: (input) => client.patch('/users/me/profile', input),
    deleteMe: () => client.delete('/users/me', { body: { confirm: true } }),
    checkHandleAvailability: (handle) =>
      client.get('/users/handle/availability', { handle }),
    registerPushToken: (input) => client.post('/users/me/push-tokens', input),
    listDirectory: (filters) =>
      client.get('/users/directory', filters as any).then((v) => toPage(v)),
    getRecommendations: () =>
      client.get('/users/recommendations').then((v) =>
        // Accept matches wrapped as { profile } and bare profiles; drop anything unusable.
        toArray<any>(v).flatMap((item): MemberMatch[] => {
          if (item?.profile) return [item as MemberMatch]
          if (item?.id && item?.displayName)
            return [
              { memberId: item.id, profile: item, matchScore: 0, reasons: [] },
            ]
          return []
        }),
      ),
    searchMembers: (query) =>
      client.get('/users/search', { q: query }).then((v) => toArray(v)),
    listRecentSearches: () =>
      client.get('/users/recent-searches').then((v) => toArray(v)),
    clearRecentSearches: () => client.delete('/users/recent-searches'),
    removeRecentSearch: (id) => client.delete(`/users/recent-searches/${id}`),
    sendConnectionRequest: (id) => client.post(`/users/${id}/connect`),
    respondToConnection: ({ id, status }) =>
      client.patch(`/users/connections/${id}`, { status }),
    listConnections: () =>
      client.get('/users/connections').then((v) => toArray(v)),
    getOnboardingProgress: () =>
      client
        .get('/users/me/onboarding')
        .then((v) => toObject<OnboardingProgress>(v)),
    advanceOnboarding: () => client.post('/users/me/onboarding/advance'),
    listBlockedAccounts: () =>
      client.get('/users/me/blocked').then((v) => toArray(v)),
    reportProblem: (input) => client.post('/users/me/report-problem', input),
    exportMyData: (categories) => {
      const query = categories?.length
        ? `?${categories.map((category) => `categories=${encodeURIComponent(category)}`).join('&')}`
        : ''
      return client.get(`/users/me/export${query}`)
    },
    blockMember: (id) => client.post(`/users/${id}/block`),
    unblockMember: (id) => client.delete(`/users/${id}/block`),
    followMember: (id) => client.post(`/users/${id}/follow`),
    unfollowMember: (id) => client.delete(`/users/${id}/follow`),
    listFollowers: (id) =>
      client.get(`/users/${id}/followers`).then((v) => toArray(v)),
    listFollowing: (id) =>
      client.get(`/users/${id}/following`).then((v) => toArray(v)),
    listGroupsInCommon: (id) =>
      client.get(`/users/${id}/groups-in-common`).then((v) => toArray(v)),
    getMemberProfile: (id) =>
      client.get(`/users/${id}`).then((v) => toObject<MemberProfile>(v)),
    listInterests: () =>
      client.get('/users/interests').then((v) => toArray<string>(v)),
    getTips: () => client.get('/users/me/tips'),
    resetTips: () => client.delete('/users/me/tips'),
    markTipsSeen: (input) => client.post('/users/me/tips/seen', input),
    getProfileCompleteness: () => client.get('/users/me/completeness'),
    getHistoryCounts: () => client.get('/users/me/history'),
    getSettings: () => client.get('/users/me/settings'),
    updateSettings: (input) => client.patch('/users/me/settings', input),
    getLocationSharing: () => client.get('/users/me/location'),
    shareLocation: (input) => client.put('/users/me/location', input),
    stopSharingLocation: () => client.delete('/users/me/location'),
    listNearby: (params) =>
      client
        .get('/users/nearby', params as any)
        .then((v) => toPage<MemberProfile>(v).items),
    listDataExports: () =>
      client.get('/users/me/exports').then((v) => toArray(v)),
    requestDataExport: (input) => client.post('/users/me/exports', input),
    getDataExport: (exportId) => client.get(`/users/me/exports/${exportId}`),
    reportMember: (id, input) => client.post(`/users/${id}/report`, input),
    listMutuals: (id, params) =>
      client.get(`/users/${id}/mutuals`, params as any).then((v) => toArray(v)),
    listOpenSpacesIn: (id) =>
      client.get(`/users/${id}/spaces`).then((v) => toArray(v)),
  }
}

export const usersApi: UsersService = createUsersService()
