import {
  spaceMemberUserId,
  type Space,
  type SpaceMember,
} from '@/api/services/spaces.service'

const MODERATOR_ROLES = ['MODERATOR', 'LEADER']

/**
 * True when the signed-in member moderates this space. Uses the space detail's
 * own role first, then the member list as a fallback.
 */
export function isSpaceModerator(
  space: Space | undefined,
  members: SpaceMember[],
  userId?: string,
): boolean {
  if (!userId) return false
  // The creator moderates their space, and `moderators` lists the rest.
  if (space?.createdById === userId) return true
  if (space?.moderators?.some((m) => m.userId === userId)) return true
  const roles = [space?.myRole, space?.membership?.role]
  if (roles.some((role) => role && MODERATOR_ROLES.includes(role))) return true
  return members.some(
    (member) =>
      spaceMemberUserId(member) === userId &&
      !!member.role &&
      MODERATOR_ROLES.includes(member.role),
  )
}
