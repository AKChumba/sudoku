# Building and signing a release

## Requirements
- Node.js 22.13 or newer, JDK 17 or 21
- Android SDK with platforms 36 and 37 and build-tools 36.0.0 and 37.0.0 (Gradle fetches missing ones once SDK licences are accepted) (set `ANDROID_HOME`)

```powershell
npm ci
npm test
npm run typecheck
```

## 1. Create your upload key (once)
```powershell
keytool -genkeypair -v -storetype PKCS12 -keystore C:\keys\kitocha-upload.keystore -alias kitocha -keyalg RSA -keysize 2048 -validity 10000
```
**Back up the file and password somewhere safe, outside this project.** Enrol in Play App Signing when
you upload; Google then holds the app signing key and you can ask for an upload key reset if you lose this.

## 2. Tell Gradle about the key
Add to `%USERPROFILE%\.gradle\gradle.properties` (not to the project):
```
KITOCHA_KEYSTORE=C:/keys/kitocha-upload.keystore
KITOCHA_STORE_PASSWORD=...
KITOCHA_KEY_ALIAS=kitocha
KITOCHA_KEY_PASSWORD=...
```

## 3. Configure ads
See [ADMOB.md](ADMOB.md). Set `APP_ENV=production` in `.env.local`.

## 4. Build the bundle
Raise `ANDROID_VERSION_CODE` for every upload, and `version` in `package.json` for a new public version.
```powershell
npm run prebuild
cd android
.\gradlew.bat bundleRelease
```
Output: `android\app\build\outputs\bundle\release\app-release.aab`

`android/` is generated; change `app.config.ts` or a file in `plugins/` instead of editing it.

## Test build
`.\gradlew.bat assembleRelease` gives an installable APK. Without a configured key it is debug-signed,
which is fine for testing and rejected by Google Play.

## Development
`npm run android` installs a debug build and starts Metro. Expo Go cannot run this app because it
includes the AdMob native library.
