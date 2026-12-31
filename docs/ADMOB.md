# AdMob setup

## Where ads appear
| Format | Where | Rule |
|---|---|---|
| Banner | Home, Daily and Statistics | Never on the puzzle screen |
| Interstitial | Leaving the result screen | At least 2 finished puzzles and 3 minutes since the last one, and not within 1 minute of a rewarded ad |
| Rewarded | Out of hints (+1 hint) or out of mistakes (+1 chance) | Always optional; reward only if Google reports it earned |

The frequency cap is in `src/ads/policy.ts`. If an ad fails to load or you are offline, the game carries on.

## Test ads
Debug builds always use Google's test units. Release builds use test units too unless you configure your
own. **Never tap your own live ads**; to try a production build on your phone, register it as a test
device in AdMob (Settings → Test devices).

## Using your own IDs
1. In AdMob, add an Android app and create one **banner**, one **interstitial** and one **rewarded** ad unit.
2. Copy `.env.example` to `.env.local` (git ignores it) and fill in:
   ```
   APP_ENV=production
   ADMOB_APP_ID=ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX
   ADMOB_BANNER_ID=ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX
   ADMOB_INTERSTITIAL_ID=ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX
   ADMOB_REWARDED_ID=ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX
   PRIVACY_POLICY_URL=https://your-site/privacy
   ```
3. Run `npm run prebuild` (the app ID goes into the Android manifest), then build.

With `APP_ENV=production` the build stops if any ID is missing or is a Google test ID.

## Consent (Google UMP)
The app asks UMP for consent status at every start and shows the form when required, before any ad is
requested. **You must create the message** in AdMob → Privacy & messaging → European regulations (and,
if you wish, US state regulations) and publish it for this app, or no form will appear and EEA users may
get no ads. "Advertising choices" appears in Settings when Google says it is required.

## app-ads.txt
1. In AdMob → Apps → View all apps → app-ads.txt, copy your line. It looks like:
   `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`
2. Publish it as a plain text file at the root of your website: `https://your-site/app-ads.txt`.
3. Enter that same site as the **Website** in the Play Console store listing contact details.
4. Allow at least 24 hours, then check the status in AdMob.

## Audience
The app caps ad content at **PG** and is meant for ages **13+**. Do not select child age groups in Play
Console unless you first change the ad setup to meet the Families policy (child-directed tagging, `G`
content and a Families-certified ad configuration).
