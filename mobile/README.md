# BSFLY IoT app

Expo SDK 58 app for Android and web. It replaces the old Ionic client in `app/` with the same design.

| | |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, Expo Router, React Compiler |
| Animation | Reanimated 4. Respects the system's reduce motion setting. |
| Auth | Clerk, headless: our own sign-in, sign-up, code and reset screens |
| Live data | MQTT over WebSockets, subscribe-only |
| Tests | Jest + React Native Testing Library |

## Run it

```bash
cp .env.example .env
npm install
npx expo start --web                              # browser, http://localhost:8081
EXPO_PUBLIC_DEMO=1 npx expo start --web --clear   # fake data, no accounts needed
```

| Script | Does |
|---|---|
| `npm start` | Metro dev server |
| `npm run web` | open in the browser |
| `npm run android` | open on a connected phone or emulator |
| `npm test` | Jest |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |

## Environment

Read from `EXPO_PUBLIC_*` at build time, so every value ends up in the bundle. Put no server secrets here.

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_BACKEND_URL` | REST backend, default `http://localhost:5000` |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `EXPO_PUBLIC_MQTT_BROKER_URL` | Broker WebSocket URL, for EMQX `wss://<host>:8084/mqtt` |
| `EXPO_PUBLIC_MQTT_USERNAME`, `EXPO_PUBLIC_MQTT_PASSWORD` | The subscribe-only broker user |
| `EXPO_PUBLIC_DEMO` | `1` runs with fake data and no backend, broker or Clerk account |

The server must list the app's origin in `ALLOWED_ORIGINS`: `http://localhost:8081` locally, the Vercel URL in production.

## Demo mode

With `EXPO_PUBLIC_DEMO=1`, Metro resolves `@clerk/expo` to `src/demo/clerk.tsx` and `mqtt` to `src/demo/mqtt.ts`, and API calls are answered by `src/demo/install.ts`. Restart Metro with `--clear` after changing it.

| Try | Happens |
|---|---|
| Any email and password | Signs in |
| Password `wrong-password` | "Wrong password" |
| Email starting with `new-device` | Asks for an email code |
| Forgot password with an email starting with `nobody` | "No account uses this email" |
| Sign up with an email starting with `taken` | "This email already has an account" |
| Code | `424242` |

## Sign-in

The screens live in `src/app/sign-in.tsx`, `sign-up.tsx`, `forgot-password.tsx` and `sso-callback.tsx`, built on Clerk's headless hooks. `src/features/account/authError.ts` turns Clerk error codes into plain messages on the right field. Users must agree to the terms first. The agreement is stored on the device and asked again only when `TERMS_VERSION` in `src/features/terms/terms.ts` changes.

Clerk setup:

1. Enable email + password, email codes and Google in the Clerk dashboard.
2. Under Native applications, add Android with package `com.cpe.bsflyiot` and the release certificate SHA-256.
3. Allow the redirect URL `bsfly://sso-callback`.
4. On the web, sign-up shows Clerk's bot check in the `clerk-captcha` element.

## Android

Clerk needs native modules that Expo Go doesn't include, so use a development build:

```bash
eas build -p android --profile development
npx expo start --dev-client
```

Demo mode works in Expo Go. Release APKs are built by CI: see [docs/android.md](../docs/android.md).

## Web

`vercel.json` builds the static site with `npx expo export -p web` into `dist/`. On Vercel, set the root directory to `mobile` and add the `EXPO_PUBLIC_*` variables.

## Layout

```
src/
  app/          screens (Expo Router): welcome, sign-in, sign-up, (app)/dashboard (Rack), light, analytics (Trends), data/backup (Export data), devices, about
  features/     account (auth UI), terms, rack (drawer drawing), backup
  components/   ui kit, shell, motion, Terms sheet
  context/      devices, app lifecycle, notifications
  services/     MQTT socket, notifications, offline cache
  hooks/        alerts, online status
  platform/     storage, clipboard, network, file saving, per-platform bits
  theme/        tokens, fonts, light and dark
  demo/         fake Clerk, MQTT and API for demo mode
  utils/        API client
jest/           test mocks
```
