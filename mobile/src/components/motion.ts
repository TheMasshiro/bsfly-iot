import { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { tokens } from "@/theme/tokens";

export function useEnter() {
  const reduce = useReducedMotion();
  return (index = 0) => (reduce ? undefined : FadeInDown.delay(index * 70).duration(480).easing(tokens.ease));
}
