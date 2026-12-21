import { Modal, type ModalProps } from 'react-native'
import { StatusBar } from 'expo-status-bar'

import { useResolvedScheme } from '@/hooks/use-theme'

/**
 * A React Native Modal that keeps the status bar readable. A modal is its own layer on
 * iOS, so the root status-bar style does not always apply to it; this sets the style to
 * match the app theme for as long as the modal is open. Use it instead of `Modal`.
 */
export function AppModal({ children, ...props }: ModalProps) {
  const scheme = useResolvedScheme()
  const open = props.visible ?? true
  return (
    <Modal {...props}>
      {open && <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />}
      {children}
    </Modal>
  )
}
