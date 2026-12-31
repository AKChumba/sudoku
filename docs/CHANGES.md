# Changes from the foundation

Foundation: [FinbertMDS/sudoku-apps](https://github.com/FinbertMDS/sudoku-apps) at `480320f` (MIT,
© Finbert Ngo). Its licence is kept in `LICENSE` and listed in the app.

## Carried over
- Puzzle generator `sudoku-gen` 1.0.2 (MIT) and the grid, note and solved-board helpers
- Rules: mistake limit of 5, notes, smart notes, highlighting options, hide completed digits
- Per-level statistics by period
- English, Japanese and Vietnamese
- AdMob through `react-native-google-mobile-ads`, with Google UMP consent

## Rewritten
- All screens and visual design (Kitocha identity, light and dark, phone and tablet layouts)
- Game state is now one pure, tested state machine in `src/game/session.ts`
- Storage is one small module over AsyncStorage
- Expo SDK 53 → 58, React Native 0.79 → 0.88, ads library 15 → 17

## Added
Daily Sudoku with calendar and streaks, conflict highlighting across the board, pause cover, sounds and
vibration settings, rewarded hints and extra chance, interstitial frequency cap, original icon, splash
and sounds, release signing from outside the repository, production ID check, automated tests.

## Removed
- The separate Killer Sudoku app and all iOS and web targets
- Multiple player profiles and the leaderboard between them
- Online background images and daily quotes, and the update checker
- The original author's AdMob IDs, committed signing password and CI workflows
- Storage and overlay permissions the game did not need, and cleartext traffic in release builds
- The tutorial screenshots (replaced by a written How to play screen)

## Fixed
- The "rewarded" ad on the puzzle screen was an interstitial
- Undo did not restore notes
- Hint count could be saved one behind

## Known limitation
`sudoku-gen` has 10 base puzzles per difficulty, varied by swapping digits, rows and columns. Puzzles look
different but their solving patterns repeat. A larger puzzle bank would fix this.

## Runtime dependencies
| Package | Purpose |
|---|---|
| expo, react, react-native | Framework |
| expo-router, react-native-screens, react-native-safe-area-context, expo-linking | Navigation and layout |
| @react-native-async-storage/async-storage | Offline storage |
| react-native-google-mobile-ads | AdMob and UMP consent |
| sudoku-gen | Puzzles |
| expo-audio, expo-haptics | Sound and vibration |
| expo-localization | Device language |
| expo-font, @expo-google-fonts/montserrat, @expo/vector-icons | Typeface and icons |
| expo-splash-screen, expo-status-bar, expo-system-ui, expo-constants, expo-build-properties | Android configuration |

Full licence texts are in the app under Settings → Open-source licences.
