// Member perks (/perks/*). Response shapes are not published in the spec
// (empty or `object`), so the response types below are guesses. Verify them.

export interface MemberDiscount {
  [key: string]: unknown
}

export interface PurchaseLink {
  url?: string
  [key: string]: unknown
}

/** GET /perks/drops: a list of product drops, with tester quotes and my application. */
export interface ProductDrop {
  id: string
  title?: string
  [key: string]: unknown
}

export interface TesterApplication {
  id: string
  dropId?: string
  status?: string
  [key: string]: unknown
}

export interface ApplyTesterRequest {
  dropId: string
  interests: string[]
  skinType: string
  deliveryAddress: string
  motivation?: string
}

export type WouldBuy = 'YES' | 'MAYBE' | 'NO'

export interface SubmitFeedbackRequest {
  wouldBuy: WouldBuy
  comments: string
  productName?: string
  rating?: number
}
