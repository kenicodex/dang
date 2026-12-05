import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { SideDrawer } from './SideDrawer'

/** Mounted once at the root so the drawer opens from any screen, not only the tabs. */
export function AppSideDrawer() {
  const isDrawerOpen = useUIStore(s => s.isDrawerOpen)
  const closeDrawer = useUIStore(s => s.closeDrawer)
  const user = useAuthStore(s => s.user)
  const firstName = user?.displayName?.split(' ')[0] ?? ''

  return (
    <SideDrawer
      visible={isDrawerOpen}
      onClose={closeDrawer}
      name={user?.displayName ?? ''}
      avatarUri={user?.avatarUrl}
      avatarInitials={firstName.slice(0, 2).toUpperCase()}
    />
  )
}
