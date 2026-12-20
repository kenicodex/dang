export const TESTER_INTERESTS = ['Skincare', 'Fragrance', 'Body care', 'Hair']
export const SKIN_TYPES = ['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal']

export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`
}

export function discountPercent(price: number, compareAtPrice?: number) {
  if (!compareAtPrice || compareAtPrice <= price) return 0
  return Math.round((1 - price / compareAtPrice) * 100)
}
