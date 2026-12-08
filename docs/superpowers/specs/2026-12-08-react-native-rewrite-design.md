# BSFLY app rewrite: Ionic + Capacitor to React Native (Expo), phone and web

Date: 2026-12-08
Status: approved 2026-12-08

## Intent

Rebuild the BSFLY client (`app/`) in React Native so it feels native on phones and performs better than the Capacitor webview, while still shipping a browser build from the same code. The look does not change: the app keeps the current "Section Drawing" design (rack cross-section, Archivo, square corners, one colour per meaning) as it exists after commit 4eb2560. Saldo (`~/Projects/saldo`) is only the reference for the tech setup, not the look.

## Goals

- Every screen and feature of the current app works in the new app on Android and in a browser: Welcome/sign-in, Dashboard (rack section), Light, Analytics, Devices, About, Backup, the main menu, the device menu, notifications, the Terms modal, offline banner and cache, live sync, light/dark/system theme, demo mode.
- Native feel on phones: native navigation transitions, native gestures (swipe rows, pull to refresh, swipe-back), no webview.
- The design matches the current app screen for screen, at phone widths and at the wide layouts (768px split pane, 1024px side column).
- `server/` and `firmware/` are not changed. The app keeps talking to them exactly as today: REST via axios with a Clerk bearer token, MQTT over WSS for live data, commands over REST.

## Non-goals

- No redesign. Saldo's look (pots, money map, Geologica, capsules) is not used.
- No new features, no API changes, no server-side work.
- iOS is not a release target in this project. The Expo config should not block iOS, but nobody tests it (development happens on WSL without a Mac).
- No offline-first sync beyond what the current 24h cache does.

## Anti-goals (a failure even if it works)

- Wrapping web views or using react-native-web-only tricks on native that make phones feel like the old webview.
- Drifting from the current design: rounded corners, shadows on resting surfaces, a green "OK" colour, generic card dashboards.
- Picking libraries that only work on native or only on web, forcing two code paths per screen.

## Constraints

- Stack mirrors Saldo: Expo SDK 58 (React Native 0.88, React 19), Expo Router (file-based, typed routes), TypeScript strict, Reanimated 4 + react-native-worklets, react-native-gesture-handler, react-native-safe-area-context, react-native-screens, react-native-web. Use `npx expo install` for packages so versions match the SDK.
- Development build (expo-dev-client), not Expo Go, because of native notifications and fonts.
- Every dependency must work on Android and web.
- The current design source is `DESIGN.md`, `PRODUCT.md` and `app/src/theme/*.css` plus the per-component CSS. DESIGN.md and PRODUCT.md are git-excluded and the user plans to delete them, so the token values must be copied into the new code (`theme.ts`) early in the work, not referenced.
- Repo conventions: no code comments unless unavoidable; commits carry no AI trailers; UI work is checked with Playwright at phone widths plus empty and error states (on the web build), and by hand on an Android device or emulator.

## Approaches considered

- **A. New Expo app in a sibling folder, old app kept until parity.** Old and new can be compared side by side; `app/` stays usable throughout.
- **B. Replace `app/` in place.** Keeps the folder and history but leaves no working app on the branch until the end, and nothing to compare against.
- **C. A + a web build from the same code via react-native-web.** Costs: every library must support web, and the wide-screen layouts must be rebuilt in RN.

**Picked: C** (A plus web). The user wants one React Native codebase for phones and the browser.

## Decisions

### Repo layout

- New app lives in `mobile/` beside `app/`.
- When every screen and feature is at parity, delete `app/` (Ionic, Capacitor, the `android/` folder, Cypress), remove `@capacitor/assets` and `@ionic/cli` from the root `package.json`, then rename `mobile/` to `app/` and update README and `docs/`.
- Source under `mobile/src/` with the `@/*` alias, routes under `mobile/src/app/` (Saldo's layout).

### Library swaps

| Today | New |
|---|---|
| Ionic components | React Native core components + own UI kit in `src/components/ui` |
| react-router v5 + IonReactRouter | Expo Router |
| IonSplitPane / IonMenu | Expo Router layout that switches on `useWindowDimensions`: phone shell below 768px, split pane from 768px, side column from 1024px, matching the current shell |
| CSS files + `--bs-*` vars | `StyleSheet` + `src/theme/theme.ts` (light and dark token objects copied from `variables.css`) + `useTheme()` |
| `ion-palette-dark` class, matchMedia, meta theme-color | RN `useColorScheme` + stored preference (light / dark / system), `expo-system-ui` / status bar colours |
| @clerk/clerk-react + @clerk/themes | Clerk's Expo SDK (`@clerk/expo`) (works on native and web) with secure token storage on native |
| Chart.js + annotation plugin on canvas | Custom chart on `react-native-svg` with `d3-scale` / `d3-shape` (line, threshold bands, axes, drawn in the drafting style) |
| ionicons | `@expo/vector-icons` Ionicons (same glyphs) |
| @capacitor/local-notifications, @capacitor/app | `expo-notifications` (Android channels as today), RN `AppState` |
| localStorage | AsyncStorage |
| navigator.onLine + online/offline events | `@react-native-community/netinfo` |
| navigator.clipboard | `expo-clipboard` |
| Blob + anchor download, jsPDF | Native: `expo-file-system` + `expo-sharing`; web: keep Blob download. PDF generation method is the builder's call (jsPDF output as base64, or `expo-print`), same content as today |
| mqtt (browser) | `mqtt` over WSS, with a `buffer` polyfill on native |
| window.location.reload (error fallback) | Reset the error boundary and re-mount; `expo-updates` reload where available |
| Vite `--mode demo` aliases for Clerk and MQTT fakes | Same fakes, switched by an `EXPO_PUBLIC_DEMO` flag (Metro resolver alias or a provider switch) |
| `VITE_*` env vars | `EXPO_PUBLIC_BACKEND_URL`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_MQTT_BROKER_URL`, `EXPO_PUBLIC_MQTT_USERNAME`, `EXPO_PUBLIC_MQTT_PASSWORD` |

### Carried over with small edits

`utils/api.ts`, `services/socket/socket.ts`, `services/offline/OfflineService.ts`, `context/*`, `hooks/*`, `pages/Dashboard/insights.ts`, `pages/Dashboard/useFarmData.ts`, `utils/*`, `config/thresholds.ts`, `types/*`. Swap only the web and Capacitor calls listed above; keep the logic as it is.

### Design port

- Tokens: every `--bs-*` value for light and dark goes into `theme.ts`, keyed by the camelCased `--bs-*` name (`--bs-text-2` Ã¢ÂÂ `text2`) so per-component CSS ports one to one; radii are 0 everywhere; shadows only on overlays (sheets, menus, toasts).
- Typography: Archivo. RN cannot set the variable-font width axis on native, so ship static instances cut from Archivo Variable (fonttools instancer) for the widths the design uses (normal, wdth 82, wdth 72) and the weights it uses (400, 600, 700, 800, 850), loaded with `expo-font`. Readings use `fontVariant: ['tabular-nums']`.
- Rack section drawing: slab walls, the hatched substrate band, leader lines, caps and probe tags are built with Views and `react-native-svg` (the hatching as an SVG pattern).
- Motion: the two authored moments (slab walls drawing in on first load, the problem line dropping from under the device bar) are rebuilt with Reanimated; everything else instant or near-instant; respect reduced motion (`useReducedMotion`).
- Touch targets stay at least 44px; focus rings (blueline) on web.

### Deployment and accounts

- Web: same Vercel project as today (`bsfly-iot.vercel.app`, root directory `app/` after the rename). Build with `npx expo export -p web`, output `dist`, Expo Router web output `single` (static SPA, not `server`). The origin stays the same, so the server's CORS list and Clerk's allowed origins don't change. Requests from native apps send no Origin header, which the server already allows.
- Android: keep the application id `com.cpe.bsflyiot` and app name "BSFly IoT" so the new app updates the old one in place. The user has the existing signing keystore; release builds are signed with it (uploaded to EAS credentials or used for local release builds).
- Clerk: today's sign-in is Clerk's prebuilt modal (`SignInButton mode="modal"` in `Welcome.tsx`), so the enabled sign-in methods come from the Clerk dashboard. Use Clerk's Expo prebuilt auth UI where it exists and a custom flow on the same methods where it doesn't. The user registers the Android app (package name, signing SHA-256) and the redirect scheme in the Clerk dashboard; this is a setup step for the user, listed in the plan.

### Working rules during the rewrite (builder check, Claude's call)

- "Same design" means a judged visual match in side-by-side screenshots, not pixel diffs.
- `app/` is frozen except urgent fixes, which are then made in both apps. All work stays on the `refactor` branch; the cutover (delete `app/`, rename `mobile/`) is the last commit of the rewrite.

## Left to the builder

- Build order (suggested: tokens, fonts and UI kit first, then shell and navigation, then screens from the simplest).
- Exact component breakdown of the UI kit.
- PDF generation method, as long as the export matches today's.
- How demo mode swaps in the fakes.
- Test tooling for logic (jest-expo is fine).
- EAS build profiles (`eas.json`) for an Android development build and a preview APK.

## Done when

- All screens and features listed under Goals work on an Android device and in Chrome, signed in against the real backend and in demo mode.
- Side-by-side screenshots of old and new at 360px, 768px and 1280px show the same design.
- Playwright passes on the web build at phone widths, including empty and error states.
- `npx tsc --noEmit` and `npx expo lint` pass.
- `app/` removed and `mobile/` renamed to `app/`.
