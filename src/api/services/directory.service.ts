import { toArray, toObject, toPage } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type { Paginated, PaginationParams } from '@/types/common'
import type {
  AppealInput,
  BusinessInput,
  DirectoryBusiness,
  DirectoryBusinessFilters,
  DirectoryFilters,
  DirectoryInsights,
  DirectoryService,
  ResubmitVerificationInput,
  UpdateBusinessInput,
  VerificationRequestInput,
} from '@/types/directory'

export interface DirectoryServiceApi {
  listBusinesses: (
    params?: DirectoryBusinessFilters,
  ) => Promise<Paginated<DirectoryBusiness>>
  getFilters: () => Promise<DirectoryFilters | undefined>
  listOfficialServices: (q?: string) => Promise<DirectoryService[]>
  listMyBusinesses: () => Promise<DirectoryBusiness[]>
  listSavedBusinesses: (
    params?: PaginationParams,
  ) => Promise<Paginated<DirectoryBusiness>>
  getBusiness: (
    id: string,
    source?: 'qr',
  ) => Promise<DirectoryBusiness | undefined>
  createBusiness: (input: BusinessInput) => Promise<DirectoryBusiness>
  updateBusiness: (
    id: string,
    input: UpdateBusinessInput,
  ) => Promise<DirectoryBusiness>
  deleteBusiness: (id: string) => Promise<void>
  saveBusiness: (id: string) => Promise<void>
  unsaveBusiness: (id: string) => Promise<void>
  getInsights: (id: string, days?: 7 | 30 | 90) => Promise<DirectoryInsights>
  archiveBusiness: (id: string) => Promise<void>
  restoreBusiness: (id: string) => Promise<void>
  requestVerification: (
    id: string,
    input: VerificationRequestInput,
  ) => Promise<void>
  resubmitVerification: (
    id: string,
    input: ResubmitVerificationInput,
  ) => Promise<void>
  withdrawVerification: (id: string) => Promise<void>
  appealRejection: (id: string, input: AppealInput) => Promise<void>
}

const enc = encodeURIComponent

export function createDirectoryService(
  client: ApiClientInterface = apiClient,
): DirectoryServiceApi {
  const base = '/directory'
  return {
    listBusinesses: (params) =>
      client
        .get(`${base}/businesses`, params as any)
        .then((v) => toPage<DirectoryBusiness>(v)),
    getFilters: () =>
      client.get(`${base}/filters`).then((v) => toObject<DirectoryFilters>(v)),
    listOfficialServices: (q) =>
      client
        .get(`${base}/services`, q ? { q } : undefined)
        .then((v) => toArray<DirectoryService>(v)),
    listMyBusinesses: () =>
      client
        .get(`${base}/businesses/mine`)
        .then((v) => toArray<DirectoryBusiness>(v)),
    listSavedBusinesses: (params) =>
      client
        .get(`${base}/businesses/saved`, params as any)
        .then((v) => toPage<DirectoryBusiness>(v)),
    getBusiness: (id, source) =>
      client
        .get(`${base}/businesses/${enc(id)}`, source ? { source } : undefined)
        .then((v) => toObject<DirectoryBusiness>(v)),
    createBusiness: (input) =>
      client.post<DirectoryBusiness>(`${base}/businesses`, input),
    updateBusiness: (id, input) =>
      client.patch<DirectoryBusiness>(`${base}/businesses/${enc(id)}`, input),
    deleteBusiness: (id) => client.delete(`${base}/businesses/${enc(id)}`),
    saveBusiness: (id) => client.post(`${base}/businesses/${enc(id)}/save`, {}),
    unsaveBusiness: (id) => client.delete(`${base}/businesses/${enc(id)}/save`),
    getInsights: (id, days = 30) =>
      client
        .get(`${base}/businesses/${enc(id)}/insights`, { days })
        .then((v) => toObject<DirectoryInsights>(v) ?? { days }),
    archiveBusiness: (id) =>
      client.post(`${base}/businesses/${enc(id)}/archive`, {}),
    restoreBusiness: (id) =>
      client.post(`${base}/businesses/${enc(id)}/restore`, {}),
    requestVerification: (id, input) =>
      client.post(`${base}/businesses/${enc(id)}/verification`, input),
    resubmitVerification: (id, input) =>
      client.patch(`${base}/businesses/${enc(id)}/verification`, input),
    withdrawVerification: (id) =>
      client.post(`${base}/businesses/${enc(id)}/verification/withdraw`, {}),
    appealRejection: (id, input) =>
      client.post(`${base}/businesses/${enc(id)}/appeal`, input),
  }
}

export const directoryApi: DirectoryServiceApi = createDirectoryService()
