import { useNavigation } from 'expo-router'
import { useEffect } from 'react'
import { BackHandler } from 'react-native'

/**
 * Stops the user leaving the screen while `active` is true (a request is in flight):
 * no iOS swipe-back, no header back button, and Android's hardware back is ignored.
 */
export function useBlockBackWhile(active: boolean) {
  const navigation = useNavigation()

  useEffect(() => {
    navigation.setOptions({
      gestureEnabled: !active,
      headerBackVisible: !active,
    })
  }, [navigation, active])

  useEffect(() => {
    if (!active) return
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => true,
    )
    return () => subscription.remove()
  }, [active])
}
