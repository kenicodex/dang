/**
 * Two-letter initials for avatars. Accepts a missing or empty name, since some accounts
 * (for example Apple sign-ins after the first login) have no display name.
 */
export function initialsOf(name?: string | null, fallback = '??'): string {
  const trimmed = (name ?? '').trim()
  return trimmed ? trimmed.slice(0, 2).toUpperCase() : fallback
}
