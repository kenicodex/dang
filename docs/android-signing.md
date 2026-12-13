# Android release signing

The Android release APK is signed with a keystore file kept **outside git**.

| Item | Value |
| --- | --- |
| Keystore file | `dang-release.keystore` in the project root (ignored by git) |
| Key alias | `key0` |
| Keystore and key passwords | **Not stored in this repo.** Keep them in a password manager. |

## Rules

- Never commit the keystore file or its passwords.
- Keep a backup copy of the keystore outside this Mac. Google Play needs the same key for every update.
- If the keystore is lost, existing installs can't be updated with a new key, so the app would need a new Play listing.

## Building a signed APK

Android Studio: **Build → Generate Signed App Bundle / APK…**, choose **APK**, select the keystore, alias `key0`, then the **release** variant.
