# Android releases

The APK is built by GitHub Actions from `mobile/` and published on the [Releases](https://github.com/TheMasshiro/bsfly-iot/releases) page with install steps, the build details and a list of what changed.

```mermaid
flowchart TD
  T["git tag v1.2.0 && git push --tags"] --> S[Security]
  T --> C[Checks]
  S --> B
  C --> B[expo prebuild + gradle assembleRelease]
  B --> K{Release keystore secret set?}
  K -->|yes| R[Sign with release key]
  K -->|no| D[Keep debug signature]
  R --> G[GitHub Release]
  D --> G
```

## Cut a release

```bash
git checkout main && git pull
git tag v1.2.0
git push origin v1.2.0
```

The tag name becomes the version (`v1.2.0` → `1.2.0`). The workflow run number becomes the Android `versionCode`, so every build installs over the last one.

To build without a tag, open **Actions → Android APK → Run workflow**. You can type release notes in the box. That run is published as a pre-release named `build-<run number>`.

## What a release contains

- `bsfly-iot-<version>.apk` for `arm64-v8a` and `armeabi-v7a` phones, which covers practically every Android phone in use.
- A description: what the app does, your notes (manual runs), install and update steps, and a build table with the commit, size, signing key, certificate SHA-256 and APK SHA-256.
- GitHub's generated list of merged pull requests and commits since the last release.

The same APK is attached to the workflow run as an artifact.

## One-time setup

**Settings → Secrets and variables → Actions.**

Variables (they end up inside the app, so they are not secret):

| Name | Example |
|---|---|
| `EXPO_PUBLIC_BACKEND_URL` | `https://bsfly-iot.onrender.com` |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_test_…` |
| `EXPO_PUBLIC_MQTT_BROKER_URL` | `wss://<host>.emqxsl.com:8084/mqtt` |
| `EXPO_PUBLIC_MQTT_USERNAME` | `bsfly-web` |

Secrets:

| Name | What |
|---|---|
| `EXPO_PUBLIC_MQTT_PASSWORD` | Password of the subscribe-only broker user. It is still readable inside the APK, which is why that user can't publish. |
| `ANDROID_KEYSTORE_BASE64` | Optional. `base64 -w0 release.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | Optional. Keystore password |
| `ANDROID_KEY_ALIAS` | Optional. Key alias |
| `ANDROID_KEY_PASSWORD` | Optional. Key password |

Never add `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET` or `DATABASE_URL` here. They belong to the server only.

### Release key

Without the four keystore secrets, the APK keeps the shared React Native debug signature. That is fine for testing, but anyone can sign an update with that key. Make a real key once and keep a backup, because Android only installs updates signed with the same key:

```bash
keytool -genkeypair -v -storetype JKS -keystore release.jks -alias bsfly \
  -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.jks
```

Switching from the debug key to the release key means phones must uninstall the old app once.

### Clerk

In the Clerk dashboard under **Native applications**, add Android with package `com.cpe.bsflyiot` and the certificate SHA-256 from the release's build table. Allow the redirect URL `bsfly://sso-callback` for Google sign-in.

## Security gates

The APK job only starts after both of these pass:

| Job | Fails when |
|---|---|
| Secret scan | gitleaks finds a key, token or password in the files being built |
| Dependency audit | `npm audit` reports a high or critical issue in a shipped package of `mobile/` or `server/`, or a package's registry signature doesn't verify |
| Workflow lint | actionlint finds a mistake or an unsafe expression in a workflow |
| Checks | typecheck, lint or any test fails |

Both downloaded tools (gitleaks, actionlint) are pinned to a version and checked against their published SHA-256 before they run. Every job checks out with `persist-credentials: false`, and only the final release job gets write access.

## Build locally

```bash
cd mobile
npx expo prebuild -p android --clean
cd android && ./gradlew assembleRelease
```

Needs JDK 17 and the Android SDK. Or let Expo build it in the cloud: `eas build -p android --profile preview` for an APK, `--profile development` for a dev client.
