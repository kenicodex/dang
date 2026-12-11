import type { Drop, Product } from '@/types/commerce'

export const TESTER_INTERESTS = ['Skincare', 'Fragrance', 'Body care', 'Hair']
export const SKIN_TYPES = ['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal']

export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`
}

export function discountPercent(price: number, compareAtPrice?: number) {
  if (!compareAtPrice || compareAtPrice <= price) return 0
  return Math.round((1 - price / compareAtPrice) * 100)
}

// No API endpoint yet for drops or products.
export function findDrop(_id?: string): Drop | undefined {
  return undefined
}

// No API endpoint yet for drops or products.
export function findProduct(_id?: string): Product | undefined {
  return undefined
}
