# Releasing (GitHub Actions → EAS → Google Play)

- `ci.yml`: typecheck and tests on every push to `main` and on pull requests.
- `preview.yml`: run by hand; builds a test APK (test ads) on EAS.
- `release.yml`: push a tag `v*` to build `production` and submit to the closed testing track. Run by hand to choose
  `testing` or `production`, and whether to submit (off by default).

EAS holds the signing key and increases `versionCode`. Local builds are described in [RELEASE.md](RELEASE.md).

## One-time setup

1. **GitHub repo** (this folder only has the upstream project as a remote). Commit, then:
   ```powershell
   gh repo create AKChumba/sudoku --private
   git remote add origin https://github.com/AKChumba/sudoku.git
   git push -u origin kitocha:main
   ```
2. **EAS project**: done (`@alvankc/sudoku`, id in `app.config.ts`).
3. **Production variables** (AdMob IDs from [ADMOB.md](ADMOB.md)), once per name:
   ```powershell
   npx eas-cli env:create --environment production --name ADMOB_APP_ID --value "ca-app-pub-..." --visibility plaintext
   ```
   Names: `ADMOB_APP_ID`, `ADMOB_BANNER_ID`, `ADMOB_INTERSTITIAL_ID`, `ADMOB_REWARDED_ID`, `PRIVACY_POLICY_URL`, `TERMS_URL`.
4. **Signing key**: `npx eas-cli credentials -p android` → production → let EAS generate a keystore.
5. **GitHub secret**: create an access token on expo.dev, then `gh secret set EXPO_TOKEN -R AKChumba/sudoku`.
6. **Play Console**: create the app (`com.kitochagames.sudoku`) and complete [PLAY_CHECKLIST.md](PLAY_CHECKLIST.md).
7. **First upload by hand**: run *Release* with **submit off**, download the `.aab` from expo.dev and upload it in
   the Console. Google requires this once before the API can upload.
8. **Submission key**: in Play Console give the service account used for Hymnal access to this app, then
   `npx eas-cli credentials -p android` → Google Service Account Key for Play Store Submissions → upload the JSON.

## While AdMob is waiting for approval

The `testing` profile builds a signed bundle with Google's **test ads**, for internal and closed testing only.
Never promote one of these builds to production.

```powershell
npx eas-cli build --platform android --profile testing
```

Run `npx eas-cli credentials -p android` first and let EAS generate the keystore, then upload the `.aab` by hand.

## Each release

```powershell
# bump "version" in package.json, commit
git tag v1.0.0
git push origin kitocha:main v1.0.0
```

Submissions arrive as **drafts** on the closed testing track: open Play Console and roll the release out.
After the app's first published release you can set `releaseStatus` to `completed` in `eas.json`.
