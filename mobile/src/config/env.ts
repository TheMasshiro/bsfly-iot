export const env = {
  backendUrl: process.env.EXPO_PUBLIC_BACKEND_URL || "http://localhost:5000",
  clerkKey: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || "",
  mqttUrl: process.env.EXPO_PUBLIC_MQTT_BROKER_URL || "",
  mqttUsername: process.env.EXPO_PUBLIC_MQTT_USERNAME || undefined,
  mqttPassword: process.env.EXPO_PUBLIC_MQTT_PASSWORD || undefined,
  demo: process.env.EXPO_PUBLIC_DEMO === "1",
};
