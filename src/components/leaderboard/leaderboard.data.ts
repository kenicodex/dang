export interface LeaderboardEntry {
  id: string
  displayName: string
  avatarUrl: string
  points: number
}

/**
 * Maps one API leaderboard item to a row. The spec publishes no response schema
 * for /rewards/leaderboard, so this reads the likely field names and skips
 * anything without an id.
 */
export function toLeaderboardEntry(raw: unknown): LeaderboardEntry | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Record<string, unknown>
  const id = item.id ?? item.memberId
  if (typeof id !== 'string' || id.length === 0) return null
  const name =
    typeof item.displayName === 'string' ? item.displayName : 'Member'
  return {
    id,
    displayName: name,
    avatarUrl: typeof item.avatarUrl === 'string' ? item.avatarUrl : '',
    points: typeof item.points === 'number' ? item.points : 0,
  }
}
