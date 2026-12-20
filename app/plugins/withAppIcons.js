// Adds a second launcher icon ("Classic") that the app can switch to from Settings.
// - Moves the launcher entry from MainActivity to two activity-aliases (Default + Classic).
// - Copies the Classic icon files from assets/alt-icons/res into the Android res folder.
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const ALIASES = [
  { name: '.MainActivityDefault', icon: '@mipmap/ic_launcher', round: '@mipmap/ic_launcher_round', enabled: 'true' },
  { name: '.MainActivityClassic', icon: '@mipmap/ic_launcher_classic', round: '@mipmap/ic_launcher_classic_round', enabled: 'false' },
];

const isLauncher = (f) =>
  (f.action || []).some((a) => a.$['android:name'] === 'android.intent.action.MAIN') &&
  (f.category || []).some((c) => c.$['android:name'] === 'android.intent.category.LAUNCHER');

function withAliases(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application[0];
    const main = app.activity.find((a) => a.$['android:name'] === '.MainActivity');
    if (!main) throw new Error('withAppIcons: .MainActivity not found');
    main['intent-filter'] = (main['intent-filter'] || []).filter((f) => !isLauncher(f));
    app['activity-alias'] = (app['activity-alias'] || []).filter((a) => !ALIASES.some((x) => x.name === a.$['android:name']));
    for (const a of ALIASES) {
      app['activity-alias'].push({
        $: {
          'android:name': a.name,
          'android:targetActivity': '.MainActivity',
          'android:enabled': a.enabled,
          'android:exported': 'true',
          'android:icon': a.icon,
          'android:roundIcon': a.round,
        },
        'intent-filter': [{
          action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
          category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
        }],
      });
    }
    return cfg;
  });
}

function copyDir(from, to) {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, e.name), d = path.join(to, e.name);
    if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copyDir(s, d); } else fs.copyFileSync(s, d);
  }
}

function withIconFiles(config) {
  return withDangerousMod(config, ['android', (cfg) => {
    const from = path.join(cfg.modRequest.projectRoot, 'assets', 'alt-icons', 'res');
    const to = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
    copyDir(from, to);
    return cfg;
  }]);
}

module.exports = (config) => withIconFiles(withAliases(config));
