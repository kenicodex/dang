import React, { ReactNode, useEffect, useState } from 'react'
import {
  View,
  ModalProps,
  Keyboard,
  Pressable,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native'
import { Text } from './Text'
import { useTheme } from '@/hooks/use-theme'
import { AppModal } from '@/components/ui/AppModal'

interface SheetProps extends Omit<ModalProps, 'animationType' | 'transparent'> {
  visible: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  snapPoint?: number
}

export function Sheet({
  visible,
  onClose,
  title,
  children,
  snapPoint,
  ...props
}: SheetProps) {
  // Read the live window height (not at module load), so rotation and early launch are handled.
  const { height: windowHeight } = useWindowDimensions()
  const maxHeight = Math.max(0, snapPoint ?? windowHeight * 0.6)
  const theme = useTheme()

  // Track the keyboard directly and lift the sheet by its height. Keyboard
  // events are app-wide, so this works inside the Modal's own window.
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    const show = Keyboard.addListener(showEvent, (e) =>
      setKeyboardHeight(e.endCoordinates.height),
    )
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  return (
    <AppModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      {...props}
    >
      <Pressable
        style={[styles.overlay, { backgroundColor: theme.overlay }]}
        onPress={onClose}
      >
        <View
          style={[
            styles.sheet,
            {
              maxHeight,
              backgroundColor: theme.surface,
              marginBottom: keyboardHeight,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.border }]} />
          {title && (
            <View style={[styles.header, { borderBottomColor: theme.border }]}>
              <Text variant="h3">{title}</Text>
            </View>
          )}
          <Pressable onPress={() => {}} style={styles.content}>
            {children}
          </Pressable>
        </View>
      </Pressable>
    </AppModal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    ...Platform.select({
      web: {
        boxShadow: '0 -4px 24px rgba(0,0,0,0.1)',
      },
      default: {
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: -4 },
        elevation: 16,
      },
    }),
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginVertical: 8,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  content: {
    padding: 20,
  },
})
