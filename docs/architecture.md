# Architecture

## System overview

```mermaid
flowchart LR
  subgraph Farm
    ESP[ESP32<br/>sensors + relays]
  end
  subgraph Cloud
    BROKER[(EMQX<br/>MQTT broker)]
    API[Express API<br/>server/]
    DB[(PostgreSQL<br/>Neon)]
    CLERK[Clerk<br/>auth]
  end
  subgraph Users
    APP[Expo app<br/>web + Android]
  end

  ESP -- "sensors / state (MQTT)" --> BROKER
  BROKER -- subscribe --> API
  BROKER -- "live data (read-only user)" --> APP
  API -- "commands (MQTT)" --> BROKER
  BROKER -- control --> ESP
  ESP -- "heartbeat, backfill (HTTPS + x-api-key)" --> API
  APP -- "REST + Clerk token" --> API
  API --> DB
  APP --> CLERK
  CLERK -- webhook --> API
```

The app never publishes to MQTT. Every command goes through the API, which checks membership and AUTO/MANUAL mode first.

## How a command reaches the device

```mermaid
sequenceDiagram
  participant U as App
  participant A as API
  participant B as Broker
  participant E as ESP32
  U->>A: POST /api/actuators/:deviceId:fan1 {state:true}
  A->>A: member? manual mode?
  A->>B: devices/MAC/actuators/fan1/control
  B->>E: control
  E->>B: devices/MAC/actuators/fan1/state
  B->>A: state (stored + logged)
  B->>U: state (UI updates)
```

## MQTT topics

| Topic | From | Payload |
|---|---|---|
| `devices/<MAC>/sensors` | ESP32 | `{drawerName, temperature, humidity, leftSubstrate, centerSubstrate, rightSubstrate, ammonia}` |
| `devices/<MAC>/actuators/<name>/state` | ESP32 | `{state}` |
| `devices/<MAC>/actuators/<name>/control` | API | `{state}` |
| `devices/<MAC>/actuators/mode/control` | API | `{state: "auto" \| "manual"}` (retained) |

## Who can call what

| Caller | Auth | Endpoints |
|---|---|---|
| App user | Clerk Bearer token | everything under `/api` except device-only routes |
| ESP32 | `x-api-key` | `POST /api/devices/<MAC>/heartbeat`, `POST /api/sensors`, `GET /api/actuators/<MAC>:<name>` |
| Clerk | Svix signature | `POST /api/webhooks/clerk` |
| Anyone | none | `GET /api/time`, `GET /health` |

The API counts a device as online if its last heartbeat or MQTT message arrived in the past 20 s. It works this out when it reads the device, so no background job has to mark devices offline.

## Repo layout

```
firmware/   ESP32 PlatformIO project (lib/bsfly = reusable library)
mobile/     Expo + React Native client for Android and web
app/        old Ionic + Capacitor client, replaced by mobile/
server/     Express API, Drizzle schema, migrations
docs/       you are here
.github/    CI, security scans, Android release builds
```
