# BSFly IoT mobile

Expo SDK 58 app for Android and web. Environment variables are read from `EXPO_PUBLIC_*` at build time:

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_BACKEND_URL` | REST backend, default `http://localhost:5000` |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `EXPO_PUBLIC_MQTT_BROKER_URL`, `EXPO_PUBLIC_MQTT_USERNAME`, `EXPO_PUBLIC_MQTT_PASSWORD` | MQTT broker for live readings |
| `EXPO_PUBLIC_DEMO` | `1` runs with fake data and no backend, broker or Clerk account |

```bash
npm install
npx expo start
EXPO_PUBLIC_DEMO=1 npx expo start --web
```

With `EXPO_PUBLIC_DEMO=1`, Metro resolves `@clerk/expo` to `src/demo/clerk.tsx` and `mqtt` to `src/demo/mqtt.ts`.

## User setup

1. In the Clerk dashboard, open the application and enable the sign-in methods the app uses.
2. Under Native applications, add Android with package name `com.cpe.bsflyiot` and the SHA-256 signing certificate fingerprint of the release keystore. Print it with `keytool -list -v -keystore <path-to-keystore> -alias <alias>` and copy the `SHA256` value.
3. Allow the redirect URL `bsfly://`, the app scheme from `app.config.ts`.
4. Put the publishable key in `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`.
