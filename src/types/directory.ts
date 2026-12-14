// Member business directory (/directory/*). Request bodies follow the spec's DTOs.
// Response shapes are not published in the spec, so the response types below are
// assumptions. Read the fields only when present.

export type DirectoryVerificationState =
  'UNVERIFIED' | 'PENDING' | 'NEEDS_CHANGES' | 'REJECTED' | 'VERIFIED'

export interface DirectoryBusiness {
  id: string
  name: string
  tagline?: string | null
  ownerRole?: string | null
  email?: string | null
  whatsapp?: string | null
  description?: string | null
  industry?: string | null
  city?: string | null
  country?: string | null
  websiteUrl?: string | null
  instagram?: string | null
  logoUrl?: string | null
  showOnProfile?: boolean
  verified?: boolean
  verificationState?: DirectoryVerificationState
  archived?: boolean
  services?: { id: string; name: string }[]
  [key: string]: unknown
}

export interface DirectoryService {
  id: string
  name: string
  category?: string | null
  [key: string]: unknown
}

export interface DirectoryFilterOption {
  value: string
  count: number
}

export interface DirectoryFilters {
  industries: DirectoryFilterOption[]
  cities: DirectoryFilterOption[]
}

export interface DirectoryBusinessFilters {
  q?: string
  industry?: string
  city?: string
  serviceId?: string
  ownerId?: string
  verifiedOnly?: boolean
  page?: number
  pageSize?: number
}

export interface DirectoryInsights {
  days: number
  totals?: { views?: number; saves?: number; qrScans?: number }
  perDay?: { date: string; views?: number; saves?: number; qrScans?: number }[]
  [key: string]: unknown
}

/** POST /directory/businesses and PATCH /directory/businesses/{id}. */
export interface BusinessInput {
  name: string
  tagline?: string
  ownerRole?: string
  email?: string
  whatsapp?: string
  showOnProfile?: boolean
  description?: string
  industry?: string
  city?: string
  country?: string
  websiteUrl?: string
  instagram?: string
  phone?: string
  logoUploadId?: string
  serviceIds?: string[]
  newServices?: string[]
}

export type UpdateBusinessInput = Partial<BusinessInput> & {
  removeLogo?: boolean
}

export interface VerificationRequestInput {
  cacNumber: string
  proofUploadId: string
  note?: string
}

export type ResubmitVerificationInput = Partial<VerificationRequestInput>

export interface AppealInput {
  note: string
  cacNumber?: string
  proofUploadId?: string
}
