const CONTACT_NAME_OVERRIDES: Record<string, string> = {}

export function contactDisplayName(memberId: string, fallback: string): string {
  return CONTACT_NAME_OVERRIDES[memberId] ?? fallback
}
