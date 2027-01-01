// Node's fs, loaded without its type package (this file is config, not app code).
const fs: { existsSync(path: string): boolean } = require('fs')
import type { ExpoConfig } from 'expo/config'

// Firebase key files are added locally (see docs/push-setup.md). Until they exist, the
// Firebase native setup is skipped so the build still works without them.
const GOOGLE_SERVICES_JSON = './google-services.json'
const GOOGLE_SERVICE_INFO_PLIST = './GoogleService-Info.plist'
// Each platform checks its own file, so an iOS build still gets its plist without the Android JSON.
const hasAndroidFirebaseKey = fs.existsSync(GOOGLE_SERVICES_JSON)
const hasIosFirebaseKey = fs.existsSync(GOOGLE_SERVICE_INFO_PLIST)

type Variant = 'development' | 'preview' | 'production'

const VARIANT = (process.env.APP_VARIANT as Variant | undefined) ?? 'production'

const VARIANT_CONFIG: Record<
  Variant,
  { name: string; iosBundleId: string; androidPackage: string; scheme: string }
> = {
  development: {
    name: 'dang (Dev)',
    iosBundleId: 'com.danglifestyle.dev',
    androidPackage: 'com.danglifestyle.dev',
    scheme: 'dang-dev',
  },
  preview: {
    name: 'dang (Preview)',
    iosBundleId: 'com.danglifestyle.preview',
    androidPackage: 'com.danglifestyle.preview',
    scheme: 'dang-preview',
  },
  production: {
    name: 'dang',
    iosBundleId: 'com.danglifestyle.app',
    androidPackage: 'com.danglifestyle.app',
    scheme: 'dang',
  },
}

const variant = VARIANT_CONFIG[VARIANT]

const config: ExpoConfig = {
  name: variant.name,
  slug: 'dang',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: variant.scheme,
  userInterfaceStyle: 'automatic',
  ios: {
    icon: './assets/images/icon.png',
    bundleIdentifier: variant.iosBundleId,
    // Push needs the APNs entitlement. Development builds use the sandbox, others production.
    entitlements: {
      'aps-environment':
        VARIANT === 'development' ? 'development' : 'production',
    },
    buildNumber: '34',
    ...(hasIosFirebaseKey
      ? { googleServicesFile: GOOGLE_SERVICE_INFO_PLIST }
      : {}),
    usesAppleSignIn: true,
    infoPlist: {
      // Only standard HTTPS/TLS and OS keychain storage are used, so the app is exempt from export-compliance review.
      ITSAppUsesNonExemptEncryption: false,
      // Keeps the live room's microphone running when the app is in the background.
      // Without it iOS suspends the call and the mic cuts out.
      UIBackgroundModes: ['audio', 'remote-notification', 'voip'],
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#2D25C0',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    package: variant.androidPackage,
    versionCode: 34,
    permissions: ['android.permission.POST_NOTIFICATIONS'],
    ...(hasAndroidFirebaseKey
      ? { googleServicesFile: GOOGLE_SERVICES_JSON }
      : {}),
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    // Push notifications (FCM). The native setup needs the key files above.
    '@react-native-firebase/app',
    '@react-native-firebase/messaging',
    // react-native-firebase needs dynamic frameworks on iOS, or pod install fails.
    // enableSceneSupport adopts the UIKit scene lifecycle with Expo's scene delegate. It
    // requires no UIApplicationSceneManifest in infoPlist (the plugin generates it).
    [
      'expo-build-properties',
      { ios: { useFrameworks: 'dynamic', enableSceneSupport: true } },
    ],
    // Copies the call ringtones into Android's raw resources for notification channels.
    './plugins/with-ringtones.js',
    [
      'expo-audio',
      {
        microphonePermission: 'Allow Dang to record voice notes in chat.',
      },
    ],
    [
      'expo-media-library',
      {
        photosPermission: 'Allow Dang to access your photos to save images.',
        savePhotosPermission: 'Allow Dang to save images to your photos.',
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#F5F4F0',
        image: './assets/images/dang-logo-black.png',
        imageWidth: 180,
        dark: {
          backgroundColor: '#1A1A1A',
          image: './assets/images/dang-logo-white.png',
        },
      },
    ],
    'expo-secure-store',
    // Daily call SDK: camera/mic permissions, foreground service, native WebRTC.
    [
      '@daily-co/config-plugin-rn-daily-js',
      // Screen share needs a native rebuild (iOS adds a broadcast extension).
      { enableCamera: true, enableMicrophone: true, enableScreenShare: true },
    ],
    'expo-apple-authentication',
    // Google sign-in plugin: only added once the reversed iOS client ID is set in EAS.
    ...(process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME
      ? [
          [
            '@react-native-google-signin/google-signin',
            { iosUrlScheme: process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME },
          ] as [string, Record<string, unknown>],
        ]
      : []),
    [
      'expo-calendar',
      {
        calendarPermission:
          'Allow $(PRODUCT_NAME) to add events you RSVP to into your calendar.',
        remindersPermission:
          'Allow $(PRODUCT_NAME) to add reminders for live sessions and events you follow.',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Allow $(PRODUCT_NAME) to access your photos so you can set a profile picture.',
        cameraPermission:
          'Allow $(PRODUCT_NAME) to access your camera so you can take a profile picture.',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  updates: {
    url: 'https://u.expo.dev/998bd57e-854b-4dac-bd7d-a7d3a19b0b75',
  },
  runtimeVersion: {
    policy: 'appVersion',
  },
  extra: {
    eas: {
      projectId: '998bd57e-854b-4dac-bd7d-a7d3a19b0b75',
    },
  },
}

export default config
