# BSFLY IoT

[![CI](https://github.com/TheMasshiro/bsfly-iot/actions/workflows/ci.yml/badge.svg)](https://github.com/TheMasshiro/bsfly-iot/actions/workflows/ci.yml)
[![Security](https://github.com/TheMasshiro/bsfly-iot/actions/workflows/security.yml/badge.svg)](https://github.com/TheMasshiro/bsfly-iot/actions/workflows/security.yml)
[![Android APK](https://github.com/TheMasshiro/bsfly-iot/actions/workflows/android.yml/badge.svg)](https://github.com/TheMasshiro/bsfly-iot/actions/workflows/android.yml)

IoT environmental control for Black Soldier Fly larvae farming. An ESP32 reads the sensors in each drawer and switches the fans, heater, humidifiers, pump and grow light. You watch and control it from your phone or a browser.

```mermaid
flowchart LR
  ESP[ESP32<br/>firmware/] <-->|MQTT| B[(Broker)]
  B <-->|MQTT| API[API<br/>server/]
  ESP -->|HTTPS| API
  API --> DB[(PostgreSQL)]
  APP[App<br/>mobile/] -->|REST| API
  B -->|live data| APP
```

## Get the app

- **Android:** download the latest `bsfly-iot-<version>.apk` from [Releases](https://github.com/TheMasshiro/bsfly-iot/releases) and open it on your phone. Each release lists what changed and how to install it.
- **Web:** the same app runs in the browser, hosted on Vercel.

## What's inside

| Folder | What | Stack |
|---|---|---|
| [`mobile/`](mobile/README.md) | The app: dashboard, controls, light schedule, trends, export, devices | Expo SDK 58, React Native 0.88, Expo Router, Clerk (headless) |
| [`server/`](server/README.md) | REST API, MQTT bridge, reports | Node 20+, Express 5, Drizzle, Postgres |
| [`firmware/`](firmware/README.md) | Sensors, relays, LCDs, SD buffer, OTA | ESP32, PlatformIO, `lib/bsfly` |
| [`docs/`](docs) | Architecture, database, deployment, Android releases | Mermaid diagrams |
| `app/` | The old Ionic client, kept until `mobile/` replaces it | Ionic 8, React 19, Capacitor |

## How it works

```mermaid
flowchart TD
  S[Sensors every 5 s] --> C{AUTO mode?}
  C -->|yes| R[ESP32 switches relays itself]
  C -->|no| W[Waits for commands from the app]
  S --> P[Publish to MQTT]
  P --> D[(Stored by the API)]
  P --> L[Live on the dashboard]
  S -.->|offline| SD[(microSD)] -.->|back online| D
```

## Quick start (local)

### 1. Server
```bash
cd server
cp .env.example .env        # fill in Clerk + MQTT
docker compose up -d        # local Postgres
npm install
npm run db:migrate
npm run dev                 # http://localhost:5000
```

### 2. App
```bash
cd mobile
cp .env.example .env        # EXPO_PUBLIC_BACKEND_URL=http://localhost:5000
npm install
npx expo start --web        # http://localhost:8081
EXPO_PUBLIC_DEMO=1 npx expo start --web --clear   # fake data, no login needed
```

Sign-in needs a development build on Android because Clerk uses native modules that Expo Go doesn't ship. See [mobile/README.md](mobile/README.md#android).

### 3. Firmware
```bash
cd firmware
cp include/credentials.h.example include/credentials.h
pio run -t upload
```
On first boot, connect to the `setupBSF` Wi-Fi hotspot and pick your network.

## Add your device

```mermaid
sequenceDiagram
  participant You
  participant App
  participant ESP32
  You->>App: Devices, then Add (MAC + name)
  App-->>You: API key (shown once)
  You->>ESP32: Paste into DEVICE_API_KEY, flash
  ESP32->>App: Heartbeat, device shows Online
  You->>App: Share join code with teammates
```

### How to get ESP32 MAC address

Run `pio device monitor`. Once the device joins Wi-Fi it prints `Device ID: AA:BB:CC:DD:EE:FF`.

You can also open `http://<device-ip>/status` from a browser on the same network and read `deviceId`.

## Tests

```bash
cd mobile && npm run typecheck && npm run lint && npm test
cd server && npm test        # API tests on in-memory Postgres
cd firmware && pio run       # compile check
```

## CI

```mermaid
flowchart LR
  T[push tag v*] --> S[Security<br/>secrets, audit, workflow lint]
  T --> K[Checks<br/>typecheck, lint, tests]
  S --> A[Build APK]
  K --> A
  A --> G[Sign] --> R[GitHub Release<br/>APK + notes]
```

| Workflow | Runs on | Does |
|---|---|---|
| [CI](.github/workflows/ci.yml) | push to `main` or `refactor`, pull requests | Typecheck, lint and test `mobile/`, test `server/` |
| [Security](.github/workflows/security.yml) | push, pull requests, every Monday | gitleaks secret scan, `npm audit` for high and critical issues, npm registry signatures, actionlint |
| [Android APK](.github/workflows/android.yml) | tag `v*`, or run by hand | Runs Security and CI first, then builds, signs and publishes the APK as a GitHub Release |
| [gitleaks](.github/workflows/gitleaks.yml) | push and pull requests to `main` | Scans the pushed commits for secrets |

Dependabot opens weekly update PRs for `server/` and GitHub Actions, and security-only PRs for `mobile/` so Expo's pinned versions stay in step with the SDK. How to cut a release: [docs/android.md](docs/android.md).

## Docs

- [Architecture](docs/architecture.md): data flow, MQTT topics, who can call what
- [Database](docs/database.md): schema diagram, setup, migrating from MongoDB
- [Deployment](docs/deployment.md): free hosting with Neon, Render, Vercel, EMQX and Clerk
- [Android releases](docs/android.md): CI builds, signing, versions, installing
- [App](mobile/README.md): environment, demo mode, auth, project layout
- [Firmware](firmware/README.md): wiring, build, OTA

## License

[MIT](LICENSE)
