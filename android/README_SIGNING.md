# Android release signing (FinTrack)

FinTrack is published with **Play App Signing**: Google holds the app signing key and
you sign each upload with your own **upload key**. The upload key must never be in this
repository.

## Rules

- Keep the keystore **outside** the repo folder (for example `~/keys/fintrack-upload.jks`)
  and back it up in a password manager.
- Never put passwords in `android/gradle.properties`. That file is committed.
- `*.jks`, `*.keystore`, `*.p12` and `*.pem` are git-ignored. Check `git status` before you commit.

## 1. Create an upload key (only when you need a new one)

```sh
keytool -genkeypair -v -storetype PKCS12 \
  -keystore ~/keys/fintrack-upload.jks \
  -alias fintrack_upload -keyalg RSA -keysize 4096 -validity 10000
```

## 2. Tell Gradle where it is

Put these in your **user** Gradle properties (`~/.gradle/gradle.properties`, or
`%USERPROFILE%\.gradle\gradle.properties` on Windows), or set them as environment variables
in CI:

```properties
MYAPP_UPLOAD_STORE_FILE=/home/you/keys/fintrack-upload.jks
MYAPP_UPLOAD_KEY_ALIAS=fintrack_upload
MYAPP_UPLOAD_STORE_PASSWORD=...
MYAPP_UPLOAD_KEY_PASSWORD=...
```

A release build stops with a clear error if `MYAPP_UPLOAD_STORE_FILE` is not set, so an
unsigned bundle can never be produced by accident.

## 3. Build the bundle

```sh
cd android
./gradlew bundleRelease        # Windows: .\gradlew.bat bundleRelease
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`

## 4. If the upload key ever leaks

1. Make a new upload key (step 1).
2. Export its certificate:
   `keytool -export -rfc -keystore ~/keys/fintrack-upload.jks -alias fintrack_upload -file upload_certificate.pem`
3. Play Console → your app → Test and release → App integrity → App signing →
   **Request upload key reset**, and attach `upload_certificate.pem`.
4. After Google confirms the reset, sign uploads with the new key only.

Removing a key from git history does not make it secret again: anyone who cloned the repo
still has it. Resetting the upload key is what actually closes the leak.
