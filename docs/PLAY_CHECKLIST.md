# Google Play publishing checklist

## Accounts
- [ ] Play Console developer account. A **personal** account created after 13 November 2023 must first run a
      closed test with at least 12 testers opted in for 14 continuous days. Organisation accounts are exempt.
- [ ] AdMob account, app and three ad units; payment profile completed
- [ ] Website with the privacy policy and `app-ads.txt`

## Build
- [ ] Upload key created and backed up
- [ ] Real AdMob IDs, `APP_ENV=production`, `PRIVACY_POLICY_URL` set
- [ ] UMP consent message published in AdMob
- [ ] Signed AAB built; `versionCode` increased
- [ ] Tested on real phones: offline play, resume after closing, all three ad formats as a test device,
      sound and vibration, dark theme, a tablet

## Store listing
- [ ] App name: Sudoku
- [ ] Short description (80 characters): _Classic Sudoku with daily puzzles, notes and stats. Plays offline._
- [ ] Full description
- [ ] Icon: `store/play-icon-512.png`
- [ ] Feature graphic 1024×500
- [ ] At least 2 phone screenshots (4 or more recommended); tablet screenshots if you want tablet placement
- [ ] Category: Game → Puzzle
- [ ] Contact email and website

## App content declarations
- [ ] Privacy policy URL
- [ ] Ads: **Yes, contains ads**
- [ ] App access: all functionality available without sign-in
- [ ] Content rating questionnaire
- [ ] Target audience: 13 and over
- [ ] Advertising ID: **Yes**, for advertising, analytics and fraud prevention
- [ ] Government, financial and health declarations: none apply

## Data safety form
Based on Google's Mobile Ads SDK disclosure. Check the current page before submitting:
https://developers.google.com/admob/android/privacy/play-data-disclosure

| Data type | Collected | Shared | Purposes |
|---|---|---|---|
| Approximate location (from IP) | Yes | Yes | Advertising, analytics, fraud prevention |
| App interactions | Yes | Yes | Advertising, analytics, fraud prevention |
| Diagnostics | Yes | Yes | Advertising, analytics, fraud prevention |
| Device or other IDs | Yes | Yes | Advertising, analytics, fraud prevention |

- Encrypted in transit: **Yes**
- Users can request deletion: answer to match your privacy policy and contact process
- Game progress stored only on the device is not "collected"

## Premium (subscription)
- [ ] Payments profile (merchant account) set up in Play Console
- [ ] Upload a build to a testing track first; subscriptions cannot be created before that
- [ ] Monetise → Subscriptions → create `premium` (the ID cannot be changed)
- [ ] Add base plans `weekly`, `monthly` and `yearly` (auto-renewing), set prices, activate each
- [ ] Publish the terms (`docs/TERMS.md`) and privacy policy, set `TERMS_URL` and `PRIVACY_POLICY_URL`
- [ ] Licence testing: subscribe, restore and cancel once

## Release
- [ ] Internal testing first, then closed testing, then production with a staged rollout
- [ ] Watch Android vitals and AdMob policy centre after launch
