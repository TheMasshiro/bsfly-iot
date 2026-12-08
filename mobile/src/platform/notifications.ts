import { Platform } from "react-native";

export const localNotifications = {
  native: Platform.OS !== "web",
  android: Platform.OS === "android",
};
