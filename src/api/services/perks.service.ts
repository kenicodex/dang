import { toArray } from '@/api/normalize'
import type { ApiClientInterface } from '@/api/client'
import { apiClient } from '@/api/client'
import type {
  ApplyTesterRequest,
  MemberDiscount,
  ProductDrop,
  PurchaseLink,
  SubmitFeedbackRequest,
  TesterApplication,
} from '@/types/perks'

export interface PerksService {
  getMyDiscount: () => Promise<MemberDiscount>
  listDrops: () => Promise<ProductDrop[]>
  getPurchaseLink: (dropId: string) => Promise<PurchaseLink>
  applyToTest: (input: ApplyTesterRequest) => Promise<void>
  listMyApplications: () => Promise<TesterApplication[]>
  submitFeedback: (
    applicationId: string,
    input: SubmitFeedbackRequest,
  ) => Promise<void>
}

export function createPerksService(
  client: ApiClientInterface = apiClient,
): PerksService {
  return {
    getMyDiscount: () => client.get('/perks/discount/me'),
    listDrops: () => client.get('/perks/drops').then((v) => toArray(v)),
    getPurchaseLink: (dropId) =>
      client.get(`/perks/drops/${dropId}/purchase-link`),
    applyToTest: (input) => client.post('/perks/testers/apply', input),
    listMyApplications: () =>
      client.get('/perks/testers/me').then((v) => toArray(v)),
    submitFeedback: (applicationId, input) =>
      client.post(`/perks/testers/${applicationId}/feedback`, input),
  }
}

export const perksApi: PerksService = createPerksService()
