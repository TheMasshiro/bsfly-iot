# Deployment (free tiers)

```mermaid
flowchart LR
  V[Vercel<br/>mobile/ web build] --> R[Render<br/>server/]
  P[Android APK<br/>GitHub Releases] --> R
  R --> N[(Neon<br/>Postgres)]
  R <--> X[(EMQX Serverless<br/>MQTT)]
  E[ESP32] <--> X
  E --> R
  C[cron-job.org] -.->|"GET /health every 10 min"| R
  K[Clerk] -.->|webhook| R
```

| Piece | Host | Free tier catch |
|---|---|---|
| Database | Neon | 0.5 GB, compute sleeps when idle (wakes in under 1 s) |
| API | Render web service | Sleeps after 15 min with no traffic. Use the ping below. |
| Web app | Vercel Hobby | Non-commercial use only |
| MQTT | EMQX Serverless | Monthly session-minute and traffic quota |
| Auth | Clerk | Free up to a monthly active-user cap |
| Keep-alive | cron-job.org | none |
| Android builds | GitHub Actions | 2,000 minutes a month on private repos. One APK build takes about 20 to 30. |

Free tiers change. Check each provider's pricing page before relying on these limits.

## 1. Database: Neon
1. Create a project, then copy the pooled connection string.
2. Run `DATABASE_URL=… npm run db:migrate` from `server/`.

## 2. MQTT: EMQX Serverless
Create two users, then set their rules under Access Control > Authorization:

| User | Used by | Allow |
|---|---|---|
| `bsfly-server` | API + ESP32 | publish + subscribe `devices/#` |
| `bsfly-web` | browser | subscribe only: `devices/+/sensors`, `devices/+/actuators/#` |

The browser user ships in the public JS bundle and the APK, which is why it can't publish. Download the broker's CA certificate and paste it into `MQTT_ROOT_CA` in the firmware.

| Who | URL |
|---|---|
| API and ESP32 | `mqtts://<host>.emqxsl.com:8883` |
| App (web and Android) | `wss://<host>.emqxsl.com:8084/mqtt` |

## 3. API: Render
1. Create a New Web Service with the root directory set to `server`.
2. Build command: `npm ci`. Start command: `npm run db:migrate && npm start`.
3. Environment: copy every variable from `server/.env.example` except `PORT` (Render sets it) and `MONGODB_URI` (only for the one-off import). Keep `TZ=Asia/Manila` so the 19:00 light schedule runs on local time.
4. `ALLOWED_ORIGINS` replaces the built-in list, so name every origin that calls the API: the Vercel URL, plus `http://localhost:8081` if you test the web app locally against Render. The Android app sends no origin and is always allowed.
5. On cron-job.org, set `https://<service>.onrender.com/health` to run every 10 min.

That uses about 744 of Render's 750 free hours a month, so run only one free service.

If you want an API that never sleeps, use an Oracle Cloud Always Free Ampere VM instead. Install Node 20+, clone the repo, run `npm ci && npm run db:migrate`, and keep `npm start` running with systemd or `pm2`. Put Caddy in front of it for HTTPS.

## 4. Web app: Vercel
1. Import the repo and set the root directory to `mobile`. Leave the framework as Other: `mobile/vercel.json` runs `npx expo export -p web` and serves `dist/` with every path sent to `index.html`.
2. Environment: set the `EXPO_PUBLIC_*` variables from `mobile/.env.example`, with `EXPO_PUBLIC_BACKEND_URL` pointing at Render and `EXPO_PUBLIC_DEMO=0`.
3. Add the Vercel URL to `ALLOWED_ORIGINS` on Render.

## 5. Clerk
1. Copy the publishable key to the app, and the secret key to the server. The app uses its own screens on Clerk's headless API, so users never see a Clerk page.
2. Enable email + password, email verification codes and Google.
3. Under Native applications, add Android `com.cpe.bsflyiot` with the APK's certificate SHA-256, and allow the redirect URL `bsfly://sso-callback`.
4. In Webhooks, add the endpoint `https://<api>/api/webhooks/clerk` with the events `user.created`, `user.updated` and `user.deleted`. Put its signing secret in `CLERK_WEBHOOK_SECRET`.

The webhook builds the user's name from first and last name, and falls back to the email when both are empty, so neither field is required.

## 6. Android
Push a `v*` tag and GitHub Actions builds, signs and publishes the APK. Setup, signing keys and versions: [android.md](android.md).
