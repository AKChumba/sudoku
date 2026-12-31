// Signs release builds with your upload key, read from Gradle properties or
// environment variables so that no keystore or password is ever committed.
const { withAppBuildGradle } = require('expo/config-plugins');

const BLOCK = `
def kitocha = { name -> findProperty(name) ?: System.getenv(name) }
if (kitocha('KITOCHA_KEYSTORE')) {
    android.signingConfigs {
        upload {
            storeFile file(kitocha('KITOCHA_KEYSTORE'))
            storePassword kitocha('KITOCHA_STORE_PASSWORD')
            keyAlias kitocha('KITOCHA_KEY_ALIAS')
            keyPassword kitocha('KITOCHA_KEY_PASSWORD')
        }
    }
    android.buildTypes.release.signingConfig = android.signingConfigs.upload
}
// Google Play rejects debug-signed bundles, so fail early instead of producing one.
gradle.taskGraph.whenReady { graph ->
    if (!kitocha('KITOCHA_KEYSTORE') && !System.getenv('EAS_BUILD') && graph.allTasks.any { it.name == 'bundleRelease' }) {
        throw new GradleException('KITOCHA_KEYSTORE is not set. See docs/RELEASE.md.')
    }
}
`;

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes('def kitocha =')) mod.modResults.contents += BLOCK;
    return mod;
  });
