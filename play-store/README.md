# Getting FinTrack 1.7.0 onto Google Play

Everything that can be prepared in the repo is in this folder. These are the steps that are
yours to do, in order.

| # | Step | Where |
|---|---|---|
| 1 | Reset the upload key (the old one is public), wait for Google's confirmation | android/README_SIGNING.md, section 4 |
| 2 | Put a contact email in place of `[CONTACT EMAIL]` in PRIVACY_POLICY.md, TERMS_OF_SERVICE.md and SMS_PERMISSION_DECLARATION.md, then host the policy publicly. Easiest: GitHub repo Settings → Pages → Deploy from branch `main`, folder `/ (root)`. The policy is then at `https://ayush85.github.io/FinTrack/PRIVACY_POLICY.html` | GitHub |
| 3 | Build the bundle with the new upload key: `cd android && ./gradlew bundleRelease` | Your computer |
| 4 | Store listing: paste the text and upload the graphics | store-listing.md |
| 5 | Sensitive permissions: fill the SMS declaration | permissions-declaration.md |
| 6 | Data safety and the other App content forms | data-safety.md |
| 7 | Upload `app-release.aab` to the Internal testing track, install from Play on one phone, check it works | Play Console |
| 8 | Promote to Production and send for review | Play Console |

## What the release build is

| | |
|---|---|
| Package | `com.infoharness.fintrack` |
| Version | 1.7.0 (versionCode 15) |
| Target SDK | 37, Android 17 (Play currently requires 36 or higher) |
| Min SDK | 24, Android 7.0 |
| Permissions | `READ_SMS` only |
| Shrinking | R8 on, with keep rules for the SMS module |
| Native debug symbols | Included in the bundle for Play Console |

The bundle must be signed with your upload key. CI also builds a release bundle, but with a
throwaway key, only to prove the build works. Never upload a CI build.
