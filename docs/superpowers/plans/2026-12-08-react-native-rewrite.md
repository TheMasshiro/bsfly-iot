# BSFLY React Native Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `app/` (Ionic + Capacitor) as an Expo React Native app in `mobile/` that runs on Android and the web with the current Section Drawing design, then replace `app/` with it.

**Architecture:** Expo Router app under `mobile/src/app`. Logic (API, MQTT, contexts, hooks, utils) is copied from `app/src` and only its web/Capacitor calls are swapped for small platform modules in `mobile/src/platform` (`.native.ts` / `.web.ts` pairs where they differ). UI is a hand-built kit on `StyleSheet` + `useTheme()` tokens copied from `app/src/theme/variables.css`; the rack drawing and charts use react-native-svg.

**Tech Stack:** Expo SDK 58, React Native 0.88, React 19, TypeScript strict, Expo Router (typed routes), Reanimated 4, Gesture Handler, react-native-svg, d3-scale/d3-shape, @clerk/expo, mqtt + buffer, AsyncStorage, NetInfo, expo-notifications, expo-file-system, expo-sharing, expo-clipboard, expo-font, jest-expo + @testing-library/react-native, Playwright (web).

**Spec:** `docs/superpowers/specs/2026-12-08-react-native-rewrite-design.md`

## Global Constraints

- Install every Expo/RN package with `npx expo install` so versions match SDK 58.
- Every dependency must work on Android and web; no screen gets two implementations. Platform differences live only in `mobile/src/platform`.
- `server/` and `firmware/` are not modified.
- Android application id `com.cpe.bsflyiot`, app name "BSFly IoT"; release builds signed with the user's existing keystore.
- Env vars: `EXPO_PUBLIC_BACKEND_URL` (default `http://localhost:5000`), `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_MQTT_BROKER_URL`, `EXPO_PUBLIC_MQTT_USERNAME`, `EXPO_PUBLIC_MQTT_PASSWORD`, `EXPO_PUBLIC_DEMO` (`"1"` = demo mode).
- Design: radius 0 everywhere; shadow only on overlays (`--bs-overlay-shadow`); crit = out of range, warn = near edge, accent = selection/link/focus, ink fill = on/primary; no green OK state; touch targets at least 44px.
- Readings render with `fontVariant: ['tabular-nums']`.
- Reduced motion (`useReducedMotion()`) means no animation, final state shown.
- No code comments unless unavoidable. Commits have no AI trailers.
- `app/` is frozen except urgent fixes, which are made in both apps.
- Each task ends with `cd mobile && npx tsc --noEmit && npx expo lint && npx jest` green.

## Review Focus

1. App backgrounded then foregrounded (Android) or tab hidden then shown (web): MQTT reconnects and live readings resume within one refresh cycle (5 s), with no duplicate subscriptions. Test in Task 3 and Task 7.
2. Launch with no network: cached devices and last readings show with the offline banner, not a blank screen or endless spinner. Test in Task 2 and Task 8.
3. Long session: the Clerk token expires; the next REST call uses a fresh token from `getToken()`, never a cached string. MQTT keeps the broker username/password from env, as today. Test in Task 3.
4. Android font scale 200%: reading tags and nav labels truncate or wrap inside their box and never overlap the slab walls. Check in Task 8 and Task 14 (web: 200% zoom at 360px).
5. Web reload or deep link to `/data/backup`: signed out goes to `/welcome`; signed in stays. Test in Task 7.

## Execution waves

Tasks in the same wave run in parallel, at most 2 Haiku subagents at once, all on the `refactor` branch. Each agent touches only its own task's files. UI work (tasks 4 visual parts, 5, 7 shell, 8–13 screens) is done by the main session directly, alongside the Haiku agents doing logic and tests. Task 1 installs every dependency up front, so later agents never edit `package.json`. The orchestrator commits once per wave.

| Wave | Tasks (parallel) | Needs |
|---|---|---|
| 0 | 1 scaffold + install all deps | — |
| 1 | 2+3 platform + logic · 4 theme + fonts | 0 |
| 2 | 5 UI kit · 12 export generators (csv/pdf only) · 13 notification service · 10 chart scales | 1 |
| 3 | 6+7 auth + shell | 2 |
| 4 | 8 Dashboard · 9 Light · 10 Analytics · 11 Devices · 12 Backup screen · 13 About | 3 |
| 5 | 14 e2e + Android | 4 |
| 6 | 15 cutover | 5 |

Models: haiku for every subagent (user: no opus subagents).

---

### Task 1: Scaffold the Expo app

**Files:**
- Create: `mobile/package.json`, `mobile/app.config.ts`, `mobile/tsconfig.json`, `mobile/metro.config.js`, `mobile/jest.config.js`, `mobile/eslint.config.js`, `mobile/eas.json`, `mobile/.env.example`, `mobile/src/app/_layout.tsx`, `mobile/src/app/index.tsx`
- Test: `mobile/src/app/__tests__/smoke.test.tsx`

**Interfaces:**
- Produces: alias `@/*` → `mobile/src/*`; scripts `web`, `android`, `test`, `lint`, `typecheck`.

- [ ] **Step 1:** Stay on the `refactor` branch (no new branches). `npx create-expo-app@latest mobile --template default@sdk-58`, then remove the template screens.
- [ ] **Step 2:** `app.config.ts`: name "BSFly IoT", slug `bsfly-iot`, scheme `bsfly`, `android.package: "com.cpe.bsflyiot"`, `userInterfaceStyle: "automatic"`, `web.output: "single"`, plugins `expo-router`, `expo-font`, `expo-notifications`, `expo-dev-client`, `experiments.typedRoutes: true`. Icon and splash from the current `app/` assets.
- [ ] **Step 3:** `eas.json` profiles: `development` (developmentClient, apk), `preview` (apk, internal), `production` (app-bundle). `.env.example` lists the env vars above.
- [ ] **Step 4:** Add `jest-expo` and `@testing-library/react-native`. Test: render `src/app/index.tsx`, expect `getByText("BSFly IoT")`. Run → FAIL; make `index.tsx` render it → PASS.
- [ ] **Step 5:** `npx tsc --noEmit`, `npx expo lint`, `npx expo export -p web` (writes `mobile/dist/index.html`) all succeed.
- [ ] **Step 6:** Commit `chore(mobile): scaffold Expo SDK 58 app`.

### Task 2: Platform modules and offline cache

**Files:**
- Create: `mobile/src/platform/{storage,network,clipboard,polyfills}.ts`, `mobile/src/platform/saveFile.native.ts`, `mobile/src/platform/saveFile.web.ts`, `mobile/src/services/offline/OfflineService.ts`
- Test: `mobile/src/platform/__tests__/{storage,saveFile}.test.ts`, `mobile/src/services/offline/__tests__/OfflineService.test.ts`

**Interfaces:**
- Produces:
  - `storage.hydrate(prefixes: string[]): Promise<void>` loads matching AsyncStorage keys into memory at startup (awaited before the splash hides); `storage.getItem(key): string | null` reads memory synchronously; `storage.setItem(key, value): void` / `storage.removeItem(key): void` write memory then AsyncStorage in the background; `storage.keys(): string[]`.
  - `network.isOnline(): boolean`, `network.subscribe(cb: (online: boolean) => void): () => void` on NetInfo (`isConnected !== false` is online).
  - `copyText(text: string): Promise<void>` on expo-clipboard.
  - `saveFile(content: string, filename: string, mimeType: string, encoding?: "utf8" | "base64"): Promise<void>`. Web: Blob + anchor download (as `app/src/pages/Backup/Backup.tsx:720-730`). Native: write to `FileSystem.cacheDirectory + filename`, then `Sharing.shareAsync(uri, { mimeType })`.
  - `polyfills.ts` sets `global.Buffer` from `buffer` when missing; first import in `src/app/_layout.tsx`.
  - `offlineService`: same public API as `app/src/services/offline/OfflineService.ts` (`getOnlineStatus, subscribe, set, get, remove, clear`), prefix `bsfly_cache_`, expiry 24 h, on `storage` + `network`.

- [ ] **Step 1:** Tests (AsyncStorage and NetInfo jest mocks):
  - hydrate then `getItem("bsfly_cache_devices")` equals the seeded value.
  - `set("devices", [1])`, advance `Date.now` by `24*60*60*1000 + 1` → `get("devices")` is null and the key is gone.
  - `clear()` with keys `bsfly_cache_a`, `bsfly-theme` leaves only `bsfly-theme`.
  - NetInfo `isConnected: false` at start → `getOnlineStatus()` false; flipping to connected calls subscribers with `true` (Review Focus 2).
  - native `saveFile` calls `writeAsStringAsync(cacheDirectory + filename, ...)` and `shareAsync(uri, { mimeType })`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(mobile): platform storage, network, clipboard, file save`.

### Task 3: Port the logic layer

**Files:**
- Copy then edit from `app/src`: `types/device.ts`, `config/{storage,thresholds}.ts`, `utils/*`, `assets/assets.ts`, `components/ui/status.ts` → `lib/status.ts`, `pages/Dashboard/{insights,useFarmData,useReadingAlerts}.ts` → `features/rack/`, `hooks/{useOnlineStatus,useSensorAlertHandler}.ts`, `services/socket/socket.ts`, `context/{DeviceContext,LifeCycleContext,NotificationContext}.tsx`
- Create: `mobile/src/config/env.ts`, `mobile/src/auth/index.ts`
- Test: `mobile/src/features/rack/__tests__/insights.test.ts`, `mobile/src/utils/__tests__/{validation,time}.test.ts`, `mobile/src/services/socket/__tests__/socket.test.ts`

**Interfaces:**
- Consumes: Task 2 `storage`, `network`, `offlineService`.
- Produces:
  - `env: { backendUrl: string; clerkKey: string; mqttUrl: string; mqttUsername?: string; mqttPassword?: string; demo: boolean }` from `process.env.EXPO_PUBLIC_*`; replaces every `import.meta.env`.
  - `@/auth` re-exports `ClerkProvider, useAuth, useUser, useClerk, useSignIn, SignedIn, SignedOut` from `@clerk/expo`. App code imports Clerk only from `@/auth`.
  - Every other export keeps its current name and signature (`useDevice`, `useNotification`, `useLifeCycle`, `actuatorService`, `api`, `withToken`, `setAuthToken`, `readingsFor`, `scoreFor`, `issuesFor`, `useDrawerReadings`, `useActuators`, `controlsFor`, `DRAWERS`, types `Drawer, Snapshot, Reading, ControlName, Device, Status`, `statusOf`, `statusText`).
  - New `actuatorService.resume(): void`: if disconnected, reconnects using a fresh token from the getter and subscribes each topic once.
- Only these edits are allowed: env access, Clerk import path, `window.setInterval` → `setInterval`, `useAndroidNotifications` → Task 13 `useLocalAlerts` (stub returning a no-op `notify` until then), `resume()`. No other logic changes.

- [ ] **Step 1:** Tests:
  - Drawer 1 temperature above its max in `config/thresholds.ts` → `readingsFor` marks it `"crit"` and `issuesFor` returns one issue; an all-null snapshot gives every reading `"idle"`.
  - `validateMacAddress("AA:BB:CC:DD:EE:01").isValid` true, `"AABB"` false; `formatUptime(3661)` equals the old function's output.
  - socket (mock `mqtt.connect`): connect, `onSensor("d1", cb)`, emit `close`, `resume()` → `subscribe` called once per topic after reconnect and `cb` fires once per message (Review Focus 1).
  - token getter returns `"t1"` then `"t2"`; after `resume()` the MQTT connect options and the next REST `Authorization` header use `"t2"` (Review Focus 3).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Port and add `resume()`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(mobile): port API, MQTT, contexts and rack logic`.

### Task 4: Theme, tokens and fonts

**Files:**
- Create: `mobile/src/theme/{tokens,type}.ts`, `mobile/src/theme/ThemeProvider.tsx`, `mobile/scripts/make-fonts.sh`, `mobile/assets/fonts/*.ttf`
- Test: `mobile/src/theme/__tests__/{tokens,ThemeProvider}.test.ts(x)`

**Interfaces:**
- Produces:
  - `tokens.light` / `tokens.dark`: `Palette` keys `bg, surface, surface2, border, borderStrong, wall, text, text2, text3, accent, accentInk, accentSoft, substrate, substrateBg, brand, brandInk, ok, okSoft, warn, warnLine, warnSoft, crit, critInk, critSoft, idle, idleSoft`; `space = { hair: 4, xs: 8, sm: 12, md: 16, lg: 28, xl: 40 }`; `wallWidth = 3`; `sidebar = 240`; `rail = 76`; `pageMax = 1280`; `ease = Easing.bezier(0.16, 1, 0.3, 1)`; `overlayShadow` per mode.
  - `TypeStyles`: `display, headline, section, title, reading, body, caption, label` with size, weight, line height, letter spacing and family from DESIGN.md frontmatter; display size is `min(76, max(40, 0.12 * windowWidth))` via `useType()`.
  - `useTheme(): { pref: ThemePref; mode: "light" | "dark"; setPref(p: ThemePref): void; c: Palette; t: TypeStyles }`. Pref key `bsfly-theme` in `storage`; `"system"` follows `useColorScheme()`; sets the status bar style and `expo-system-ui` background to `c.bg`.
  - Font families (static instances): `Archivo-400`, `Archivo-600`, `Archivo-800` (wdth 100), `ArchivoCond-700`, `ArchivoCond-800` (wdth 82), `ArchivoXCond-850` (wdth 72). Add a family only if `rg "font-weight|font-stretch|wdth" app/src` shows a combination missing here.

- [ ] **Step 1:** `make-fonts.sh`: `fonttools varLib.instancer` on the Archivo Variable files in `app/node_modules/@fontsource-variable/archivo` (the file with both wght and wdth axes) → the six TTFs in `mobile/assets/fonts/`. Run it; commit the TTFs.
- [ ] **Step 2:** Tests:
  - parse the `:root` and `:root.ion-palette-dark` blocks of `../app/src/theme/variables.css`; for every `Palette` key, the camelCased `--bs-*` value equals `tokens.light[key]` / `tokens.dark[key]`. Delete this test in Task 15.
  - `useColorScheme` mocked `"dark"`, pref `"system"` → `mode === "dark"`, `c.bg === "#121518"`.
  - `setPref("light")` on a dark device → `mode === "light"` and `storage.getItem("bsfly-theme") === "light"`.
- [ ] **Step 3:** FAIL → implement (fonts loaded with `useFonts` behind the splash screen) → PASS.
- [ ] **Step 4:** Commit `feat(mobile): theme tokens, Archivo instances, theme provider`.

### Task 5: UI kit

**Files:**
- Create in `mobile/src/components/ui/`: `Text, Button, Icon, Page, Card, Metric, Segmented, StatusPill, SwitchRow, EmptyState, Skeleton, Sheet, Toast, Banner` (`.tsx`)
- Test: `mobile/src/components/ui/__tests__/*.test.tsx`

**Interfaces:**
- Consumes: Task 4 `useTheme`.
- Produces: same props as the matching `app/src/components/ui/*.tsx` (e.g. `Segmented<T>: { value, options, onChange, label, block?, disabled? }`), plus:
  - `Text: { variant: keyof TypeStyles; color?: keyof Palette; numberOfLines?: number }`.
  - `Button: { kind: "primary" | "outline" | "quiet"; label: string; icon?: IconName; onPress(): void; disabled?: boolean; busy?: boolean }`, height 44.
  - `Icon: { name: IconName; size?: number; color?: keyof Palette }`, `IconName` = Ionicons glyph name (`"layers-outline"`).
  - `Sheet: { open: boolean; onClose(): void; side: "bottom" | "left" | "right"; children }`: Reanimated slide, scrim, overlay shadow; a centred dialog at 768px and up when `side === "bottom"`.
  - `useToast(): { show(message: string, tone?: "default" | "crit"): void }` via `ToastProvider`.
  - `Banner: { tone: "warn" | "crit"; message: string }` (offline banner, problem line).
- [ ] **Step 1:** Tests: `Segmented` sets `accessibilityState.selected` on the current option and calls `onChange("b")`; disabled ignores presses. `StatusPill` shows the same words as today's `statusText` for warn and crit. `Button busy` shows a spinner and blocks `onPress`. `Sheet` closes on scrim press and on Android back. On web, keyboard focus on `Button` and `Segmented` draws the 2px `accent` focus ring with a 2px `bg` gap (`--bs-focus`); pointer focus does not.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Commit `feat(mobile): UI kit`.

### Task 6: Auth, Welcome, Terms, demo mode

**Files:**
- Create: `mobile/src/auth/tokenCache.ts`, `mobile/src/demo/{clerk.tsx,mqtt.ts,data.ts,install.ts}` (ported), `mobile/src/app/welcome.tsx`, `mobile/src/components/Terms.tsx`, `mobile/README.md`
- Modify: `mobile/metro.config.js`
- Test: `mobile/src/app/__tests__/welcome.test.tsx`

**Interfaces:**
- Consumes: Task 3 `@/auth`, Task 5 kit.
- Produces: root `ClerkProvider` with `publishableKey={env.clerkKey}` and `tokenCache` (expo-secure-store on native, none on web). With `EXPO_PUBLIC_DEMO=1`, `metro.config.js` resolves `@clerk/expo` → `src/demo/clerk.tsx` and `mqtt` → `src/demo/mqtt.ts`; demo state uses `storage` instead of `sessionStorage`.
- [ ] **Step 1:** Port Welcome and Terms layout and copy. Sign-in: Clerk's prebuilt Expo sign-in UI if the SDK 58 version of `@clerk/expo` provides one for native and web; otherwise a `useSignIn` flow with the strategies enabled in the dashboard. Terms must be accepted before sign-in, as today.
- [ ] **Step 2:** Tests: sign-in disabled until Terms is ticked; with `jest.mock("@/auth", () => require("@/demo/clerk"))`, pressing sign in renders `SignedIn` content.
- [ ] **Step 3:** FAIL → implement → PASS. Manual: `EXPO_PUBLIC_DEMO=1 npx expo start --web` signs in with no network.
- [ ] **Step 4:** `mobile/README.md` "User setup": in the Clerk dashboard, register Android package `com.cpe.bsflyiot` with the keystore SHA-256 and the `bsfly://` redirect.
- [ ] **Step 5:** Commit `feat(mobile): Clerk auth, welcome, terms, demo mode`.

### Task 7: Shell and navigation

**Files:**
- Create: `mobile/src/app/_layout.tsx` (providers), `mobile/src/app/index.tsx`, `mobile/src/app/(app)/_layout.tsx`, `mobile/src/app/(app)/{dashboard,light,analytics,devices,about}.tsx`, `mobile/src/app/(app)/data/backup.tsx` (placeholder `Page` + title until their task), `mobile/src/components/shell/{AppHeader,BottomNav,SideNav,BrandMark,LiveSync,ShellContext}.tsx`, `mobile/src/components/shell/nav.ts`, `mobile/src/components/{DeviceMenu,Notifications,ErrorBoundary}.tsx`
- Test: `mobile/src/app/__tests__/routing.test.tsx`, `mobile/src/components/shell/__tests__/shell.test.tsx`

**Interfaces:**
- Consumes: Tasks 3–6.
- Produces:
  - Routes `/welcome, /dashboard, /light, /analytics, /devices, /about, /data/backup`. `/` → `/dashboard` signed in, `/welcome` signed out. `(app)` layout redirects to `/welcome` when signed out; `/welcome` redirects to `/dashboard` when signed in.
  - `nav.ts`: `primaryNav` (Rack /dashboard, Light /light, Trends /analytics) and `secondaryNav` (Devices /devices, Export data /data/backup, About /about) with icons `layers-outline, sunny-outline, analytics-outline, hardware-chip-outline, download-outline, information-circle-outline`.
  - Layout on `useWindowDimensions().width`: below 768 → AppHeader + BottomNav (primary) + Menu `Sheet` (secondary); 768 and up → persistent SideNav (240 wide, 76 rail where `app/src/components/shell/shell.css` uses the rail) and content capped at 1280. Match the `shell.css` breakpoints exactly.
  - `useShell(): { openDeviceMenu(): void; openNotifications(): void; openMenu(): void }`; DeviceMenu and Notifications are `Sheet`s.
  - `LiveSync`: `refreshDevices()` every 5000 ms while signed in; `actuatorService.resume()` on `AppState` → `active` (native) and `visibilitychange` → visible (web).
  - `ErrorBoundary` fallback "Try again" resets the boundary and remounts children.
- [ ] **Step 1:** Tests (`expo-router/testing-library` `renderRouter`):
  - signed out, initial `/data/backup` → pathname `/welcome`; signed in → stays `/data/backup` (Review Focus 5).
  - width 360: BottomNav with 3 items, no SideNav. Width 1024: SideNav with 6 items.
  - `AppState` → `active` calls `actuatorService.resume` once (Review Focus 1).
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Commit `feat(mobile): shell, navigation, device menu, notifications panel`.

### Task 8: Dashboard and rack section

**Files:**
- Create: `mobile/src/features/rack/{RackSection,Slab,Probe,Hatch,ProblemLine,RelayButton}.tsx`, `mobile/src/app/(app)/dashboard.tsx`
- Test: `mobile/src/features/rack/__tests__/RackSection.test.tsx`

**Interfaces:**
- Consumes: Task 3 rack logic, Task 5 kit.
- Produces: `RackSection` with exactly the `RackSectionProps` of `app/src/pages/Dashboard/RackSection.tsx:26`.
- Port `Dashboard.tsx`, `RackSection.tsx`, `Dashboard.css`: 3px ink slab walls with a 1px top edge; substrate band as an SVG `<Pattern>` diagonal hatch in `substrate` on `substrateBg`; leader lines, caps and tags at the CSS positions; soil probes as 96-wide boxed tags hanging into the substrate; relay buttons 52 tall (off / on / locked-on per DESIGN.md); dashed frame when locked under Automatic.
- Motion (Reanimated, `ease`): slab walls draw in on first mount (scaleX 0 → 1 from the left); problem line drops from under the device bar (height 0 → measured). Durations from `Dashboard.css` keyframes. Reduced motion → no animation.
- [ ] **Step 1:** Tests: crit reading → tag in `crit` colour with range text from `rangeText` (e.g. "Above 30"); null value → "—"; relay press → `onToggle("Drawer 1", "Fan")`; `canControl=false` → relays disabled and `lockReason` shown; `stale` → values in `text3`; offline with cached readings → cached values plus the offline Banner (Review Focus 2).
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Playwright screenshots of old (`cd app && npm run dev:demo`) and new (`EXPO_PUBLIC_DEMO=1` web) at 360, 768, 1280; fix visible differences; check 200% zoom at 360 (Review Focus 4).
- [ ] **Step 4:** Commit `feat(mobile): dashboard rack section`.

### Task 9: Light page

**Files:** Create `mobile/src/app/(app)/light.tsx`, `mobile/src/features/light/*`. Test `mobile/src/features/light/__tests__/light.test.tsx`.

- Port `app/src/pages/Light/Light.tsx` + `Light.css` (ruler, accent now marker, presets, power control, warn caution note); 30 s tick with `setInterval`.
- [ ] **Step 1:** Tests: selecting a preset calls the same endpoint with the same payload as today (mock `api`); at 12:00 the now marker sits at 50% of the ruler width.
- [ ] **Step 2:** FAIL → implement → PASS; screenshot compare at 360/768/1280.
- [ ] **Step 3:** Commit `feat(mobile): light page`.

### Task 10: Chart and Analytics

**Files:** Create `mobile/src/components/Graph/{Graph,LineChart}.tsx`, `mobile/src/components/Graph/scales.ts`, `mobile/src/app/(app)/analytics.tsx`. Test `mobile/src/components/Graph/__tests__/*.test.tsx`.

**Interfaces:**
- Produces: `Graph` with exactly the `GraphProps` of `app/src/components/Graph/Graph.tsx:14` and the same fetching and caching. `LineChart: { points: { time: string; value: number }[]; lower: number; upper: number; warning: number; width: number; height: number }` on react-native-svg + d3-scale/d3-shape: hairline axes, ink line, `critSoft` bands outside `[lower, upper]`, dashed `warnLine` at `warning`, tabular tick labels, colours from `useTheme`.
- [ ] **Step 1:** Tests: y domain covers point min/max and the limits; bands render above `upper` and below `lower`; empty `points` → `EmptyState`; fetch error → error state with retry.
- [ ] **Step 2:** FAIL → implement → PASS. Port `Analytics.tsx` (330px side column at 1024 and up). Screenshot compare.
- [ ] **Step 3:** Commit `feat(mobile): svg chart and analytics`.

### Task 11: Devices page

**Files:** Create `mobile/src/app/(app)/devices.tsx`, `mobile/src/features/devices/*`. Test `mobile/src/features/devices/__tests__/devices.test.tsx`.

- Port `app/src/pages/Devices/Devices.tsx` + CSS. `navigator.clipboard.writeText` → `copyText`; `IonItemSliding` → Gesture Handler `Swipeable`; `IonAlert` / `IonActionSheet` → `Sheet`; `IonRefresher` → `RefreshControl`.
- [ ] **Step 1:** Tests: invalid MAC shows the `validateMacAddress` message and blocks submit; copying the API key calls `copyText(key)` and shows a toast; pull to refresh calls `refreshDevices`.
- [ ] **Step 2:** FAIL → implement → PASS; screenshot compare.
- [ ] **Step 3:** Commit `feat(mobile): devices page`.

### Task 12: Data export

**Files:** Create `mobile/src/app/(app)/data/backup.tsx`, `mobile/src/features/backup/{csv,pdf}.ts`, `mobile/src/features/backup/Backup.tsx`. Test `mobile/src/features/backup/__tests__/*.test.ts`.

**Interfaces:**
- Produces: `generateCSV(data: DayReading[]): string`, `generatePDFReport(data: DayReading[], startDate: Date): string` and `generateRawPDFReport(data: DayReading[], startDate: Date): string` (base64), moved out of `app/src/pages/Backup/Backup.tsx:157-620` with unchanged content; jsPDF output via `doc.output("datauristring")`, base64 part only. Files saved with `saveFile` (PDFs with `"base64"`).
- [ ] **Step 1:** Tests: `generateCSV` on a fixed 2-day fixture equals the old function's output (generate the expected string once from `app/`); PDF generators return base64 starting `JVBERi`; Backup button calls `saveFile` with today's filename pattern.
- [ ] **Step 2:** FAIL → implement → PASS. Manual: PDF opens from the Android share sheet; downloads on web.
- [ ] **Step 3:** Commit `feat(mobile): data export`.

### Task 13: About page and local notifications

**Files:** Create `mobile/src/app/(app)/about.tsx`, `mobile/src/services/notifications.ts`, `mobile/src/hooks/useLocalAlerts.ts`. Test `mobile/src/services/__tests__/notifications.test.ts`.

**Interfaces:**
- Produces: `initNotificationChannels(): Promise<void>` creating Android channels `alerts_critical`, `alerts_general`, `updates_data` with the names and importance in `app/src/services/notificationChannels.ts` (no-op on web). `useLocalAlerts(): { notify(type: Notification["type"], title: string, body: string): Promise<void> }`: `danger` → `alerts_critical`, others → `alerts_general`; asks permission once; web updates only the in-app list. `notificationService` keeps `scheduleImmediate`, `scheduleDelayed`, `cancelById`, `cancelAll`.
- [ ] **Step 1:** Tests: `notify("danger", ...)` schedules with `channelId: "alerts_critical"`; on web nothing is scheduled and the context still receives the notification.
- [ ] **Step 2:** FAIL → implement → PASS. Port About; screenshot compare.
- [ ] **Step 3:** Commit `feat(mobile): about page and local notifications`.

### Task 14: End-to-end checks and Android build

**Files:** Create `mobile/e2e/*.spec.ts`, `mobile/playwright.config.ts`.

- [ ] **Step 1:** Playwright on the demo web export (`EXPO_PUBLIC_DEMO=1 npx expo export -p web`, served locally), projects 360×780 and 1280×800: demo sign in → every route shows its title; toggle a relay; switch theme; `context.setOffline(true)` shows the offline banner; empty device list shows `EmptyState`; `/api/devices` intercepted with 500 shows the error state; 200% zoom at 360 has no overlapping text (Review Focus 4).
- [ ] **Step 2:** Run → PASS.
- [ ] **Step 3:** Android: `eas build -p android --profile preview` (or `npx expo run:android --variant release` with the user's keystore), install over the old app, check sign-in, live readings, background/foreground resume, one notification, export share, font scale 200%.
- [ ] **Step 4:** Commit `test(mobile): web e2e suite`.

### Task 15: Cutover

**Files:** Delete `app/`; rename `mobile/` → `app/`; modify root `package.json`, `README.md`, `docs/architecture.md`, `docs/deployment.md`, `.gitignore`.

- [ ] **Step 1:** `git rm -r app && git mv mobile app`; drop `@capacitor/assets` and `@ionic/cli` from the root `package.json`; delete the tokens-vs-CSS test.
- [ ] **Step 2:** Docs: stack, `EXPO_PUBLIC_*` env names, dev commands, Vercel build (`npx expo export -p web`, output `dist`, root `app/`), Android builds via EAS.
- [ ] **Step 3:** From `app/`: tsc, lint, jest, Playwright → PASS; Vercel preview loads and signs in.
- [ ] **Step 4:** Commit `chore: replace Ionic app with Expo app`.
