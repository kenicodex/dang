import { router, type Href } from 'expo-router'

/**
 * Leaves the current flow for `href` with no way back into it: pops the stack to its
 * first screen, then replaces that screen. Use after logout, sign-in and finishing onboarding.
 */
export function resetTo(href: Href) {
  router.dismissAll()
  router.replace(href)
}
