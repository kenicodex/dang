import { useTheme } from '@/hooks/use-theme'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'

import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Text } from '@/components/ui/Text'
import type { AuthUser } from '@/types/auth'
import { colors } from '@/theme/colors'
import { AppModal } from '@/components/ui/AppModal'

interface SetupItem {
  key: string
  title: string
  done: boolean
  doneText: string
  todoText: string
  emoji: string
}

/** Checklist of profile details. Each step reads from the signed-in user. */
export function profileSetupItems(user: AuthUser | null): SetupItem[] {
  return [
    {
      key: 'photo',
      title: 'Profile photo',
      done: !!user?.avatarUrl,
      doneText: `Looking good, ${user?.displayName?.split(' ')[0] ?? ''}!`,
      todoText: 'Add a clear photo of your face',
      emoji: '🖼️',
    },
    {
      key: 'verified',
      title: 'Verify your email',
      done: !!user?.isVerified,
      doneText: 'Email verified',
      todoText: 'Enter the code we sent you',
      emoji: '📱',
    },
    {
      key: 'city',
      title: 'Add your city',
      done: !!user?.location,
      doneText: user?.location ?? '',
      todoText: 'Tell sisters where you are',
      emoji: '🏙️',
    },
    {
      key: 'bio',
      title: 'Write your bio',
      done: !!user?.bio,
      doneText: 'Bio added',
      todoText: 'Tap to add a short bio',
      emoji: '📋',
    },
  ]
}

interface ProfileSetupSheetProps {
  visible: boolean
  user: AuthUser | null
  onClose: () => void
}

export function ProfileSetupSheet({
  visible,
  user,
  onClose,
}: ProfileSetupSheetProps) {
  const theme = useTheme()
  const items = profileSetupItems(user)
  const doneCount = items.filter((i) => i.done).length
  const percent = Math.round((doneCount / items.length) * 100)
  const openProfile = () => {
    onClose()
    router.push('/(account)/profile/edit')
  }

  return (
    <AppModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Tapping the dimmed backdrop closes the checklist. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close profile setup"
        />
        <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <View>
                <Text style={styles.kicker}>PROFILE SETUP</Text>
                <Text style={styles.heroTitle}>
                  You&rsquo;re {percent}% complete 🎯
                </Text>
              </View>
              <Pressable
                style={styles.closeButton}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Icon
                  name="xmark"
                  size={14}
                  tintColor={colors.light.neutral.white}
                />
              </Pressable>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  [styles.fill, { backgroundColor: theme.surface }],
                  { width: `${percent}%` },
                ]}
              />
            </View>
            <Text style={styles.heroCaption}>
              {doneCount} of {items.length} steps complete
            </Text>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            {items.map((item) => (
              <Pressable
                key={item.key}
                disabled={item.done}
                onPress={openProfile}
                style={[
                  styles.item,
                  item.done ? styles.itemDone : styles.itemTodo,
                ]}
              >
                <View
                  style={[styles.itemIcon, item.done && styles.itemIconDone]}
                >
                  <Text style={styles.itemEmoji}>{item.emoji}</Text>
                </View>
                <View style={styles.itemText}>
                  <Text
                    style={[
                      [styles.itemTitle, { color: colors.light.text }],
                      item.done && styles.itemTitleDone,
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.itemSub, item.done && styles.itemSubDone]}
                    numberOfLines={1}
                  >
                    {item.done ? item.doneText : item.todoText}
                  </Text>
                </View>
                <Icon
                  name={item.done ? 'checkmark' : 'chevron.right'}
                  size={14}
                  tintColor={item.done ? theme.success : theme.textSoft}
                />
              </Pressable>
            ))}
            <Button
              title="Complete Profile"
              onPress={openProfile}
              style={styles.cta}
            />
            <Pressable onPress={onClose} hitSlop={8}>
              <Text style={[styles.later, { color: theme.textMuted }]}>
                Remind me later
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </AppModal>
  )
}

const PURPLE = '#6C5CE7'

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  hero: {
    backgroundColor: PURPLE,
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 22,
    gap: 10,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  kicker: {
    fontSize: 11,
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '600',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '500',
    color: colors.light.neutral.white,
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    borderRadius: 3,
  },
  heroCaption: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
  },
  body: {
    padding: 20,
    gap: 10,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  itemDone: {
    backgroundColor: '#F1FBF4',
    borderColor: '#CDEBD6',
  },
  itemTodo: {
    backgroundColor: '#F4F2FD',
    borderColor: '#DCD6F7',
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E8E4FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIconDone: {
    backgroundColor: '#DDF3E4',
  },
  itemEmoji: {
    fontSize: 18,
  },
  itemText: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  itemTitleDone: {
    color: '#2E7D32',
  },
  itemSub: {
    fontSize: 13,
    color: PURPLE,
  },
  itemSubDone: {
    color: '#3E9A56',
  },
  cta: {
    marginTop: 10,
  },
  later: {
    textAlign: 'center',
    marginTop: 6,
    paddingBottom: 6,
  },
})
