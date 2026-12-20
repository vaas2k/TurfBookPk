const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('@expo/config-plugins');

// WorkManager's Room database is constructed by reflection. R8 in Expo SDK 58
// can strip its no-argument constructor from Android release builds.
const KEEP_RULES = `
# Keep constructors used reflectively by WorkManager and Room.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class * extends androidx.work.InputMerger { <init>(); }
`;

module.exports = function withWorkManagerKeepRules(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const rulesPath = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const existing = fs.readFileSync(rulesPath, 'utf8');
      if (!existing.includes('-keep class * extends androidx.room.RoomDatabase')) {
        fs.appendFileSync(rulesPath, KEEP_RULES);
      }
      return modConfig;
    },
  ]);
};
