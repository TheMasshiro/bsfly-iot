# Architecture

## System overview

![ESP32, EMQX broker, API, PostgreSQL, Clerk and the app, and how they talk](diagrams/architecture.svg)

The app never publishes to MQTT. Every command goes through the API, which checks membership and AUTO/MANUAL mode first.

## How a command reaches the device

![A command goes app → API → broker → ESP32, and the new state comes back through the broker](diagrams/command.svg)

## MQTT topics

| Topic | From | Payload |
|---|---|---|
| `devices/<MAC>/sensors` | ESP32 | `{drawerName, temperature, humidity, leftSubstrate, centerSubstrate, rightSubstrate, ammonia}` |
| `devices/<MAC>/status` | ESP32 + broker | `online` on connect; the broker publishes `offline` (last will) when the device drops (retained) |
| `devices/<MAC>/health` | ESP32 | `{uptime, heap, minHeap, rssi, sdBacklog, mqttDrops, resetReason}` (retained, every 60 s) |
| `devices/<MAC>/actuators/<name>/state` | ESP32 | `{state}`: `true`/`false`, or `{time, startTime}` for the light timer |
| `devices/<MAC>/actuators/<name>/control` | API | `{state}` |
| `devices/<MAC>/actuators/mode/control` | API | `{state: "auto" \| "manual"}` (retained) |

## Who can call what

| Caller | Auth | Endpoints |
|---|---|---|
| App user | Clerk Bearer token | everything under `/api` except device-only routes |
| ESP32 | `x-api-key` | `POST /api/devices/<MAC>/heartbeat`, `GET /api/devices/by-mac/<MAC>`, `POST /api/sensors`, `POST /api/sensors/batch`, `GET /api/actuators/<MAC>:<name>` |
| Clerk | Svix signature | `POST /api/webhooks/clerk` |
| Anyone | none | `GET /api/time`, `GET /health` |

The API counts a device as online if its last heartbeat or MQTT message arrived in the past 20 s, and as offline as soon as the broker publishes its `offline` last will. It works this out when it reads the device, so no background job has to mark devices offline.

## Repo layout

```
firmware/   ESP32 PlatformIO project (lib/bsfly = reusable library)
mobile/     Expo + React Native client for Android and web
server/     Express API, Drizzle schema, migrations
docs/       you are here
.github/    CI, security scans, Android release builds
```
