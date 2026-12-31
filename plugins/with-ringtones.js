/**
 * Copies the ringtone files from assets/sounds into the Android raw resources, so Android
 * notification channels can use them as their sound. Android sound names must be lowercase
 * with underscores, which the file names already are.
 *
 * iOS notification sounds must be added to the Xcode bundle; see docs/push-setup.md.
 */
const fs = require('fs')
const path = require('path')
const { withDangerousMod } = require('@expo/config-plugins')

const SOUNDS = ['ringtone_voice.wav', 'ringtone_video.wav']

module.exports = function withRingtones(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const projectRoot = cfg.modRequest.projectRoot
      const rawDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app/src/main/res/raw',
      )
      fs.mkdirSync(rawDir, { recursive: true })
      for (const file of SOUNDS) {
        fs.copyFileSync(
          path.join(projectRoot, 'assets/sounds', file),
          path.join(rawDir, file),
        )
      }
      return cfg
    },
  ])
}
