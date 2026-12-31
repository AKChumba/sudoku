# Kitocha Sudoku

Offline-first Android Sudoku by Kitocha Games. No account, no server.

```powershell
npm install
npm test
npm run android   # debug build on a connected device or emulator
```

| Guide | |
|---|---|
| [docs/RELEASE.md](docs/RELEASE.md) | Signing and building the AAB |
| [docs/ADMOB.md](docs/ADMOB.md) | Real ad IDs, consent, app-ads.txt |
| [docs/PLAY_CHECKLIST.md](docs/PLAY_CHECKLIST.md) | Google Play submission and data safety |
| [docs/PRIVACY_POLICY.md](docs/PRIVACY_POLICY.md) | Privacy policy template |
| [docs/CHANGES.md](docs/CHANGES.md) | What changed and dependencies |

Layout: `src/game` rules and puzzles · `src/app` screens · `src/ui` components · `src/ads` AdMob ·
`src/state` storage · `scripts` asset, translation and licence generators · `tests`.

Built on [sudoku-apps](https://github.com/FinbertMDS/sudoku-apps) by Finbert Ngo, MIT licence.

## Quick look in Expo Go
`npx expo start --go`, then scan the QR code with Expo Go on an Android phone. Ads and consent are
switched off there; use `npm run android` to test them.
