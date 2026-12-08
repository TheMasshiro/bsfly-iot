const RN = require("react-native");

const chain = () => {
  const o = {};
  for (const k of ["duration", "delay", "easing", "springify", "damping", "reduceMotion", "withCallback", "build"]) o[k] = () => o;
  return o;
};
const presets = [
  "FadeIn", "FadeOut", "FadeInDown", "FadeInUp", "FadeOutDown", "FadeOutUp",
  "SlideInDown", "SlideInUp", "SlideInLeft", "SlideInRight", "SlideOutDown", "SlideOutUp", "SlideOutLeft", "SlideOutRight",
  "LinearTransition", "ZoomIn",
];
const identity = (t) => t;
const Easing = { bezier: () => identity, linear: identity, ease: identity, cubic: identity, quad: identity, out: () => identity, in: () => identity, inOut: () => identity };

module.exports = {
  __esModule: true,
  default: { View: RN.View, Text: RN.Text, ScrollView: RN.ScrollView, Image: RN.Image, createAnimatedComponent: (c) => c },
  ...Object.fromEntries(presets.map((p) => [p, chain()])),
  Easing,
  ReduceMotion: { System: "system", Always: "always", Never: "never" },
  createAnimatedComponent: (c) => c,
  useSharedValue: (v) => ({ value: v, get() { return this.value; }, set(n) { this.value = n; } }),
  useAnimatedStyle: (fn) => fn(),
  useAnimatedProps: (fn) => fn(),
  useDerivedValue: (fn) => ({ value: fn() }),
  useReducedMotion: () => false,
  withTiming: (v, _c, cb) => {
    if (cb) cb(true);
    return v;
  },
  withDelay: (_d, v) => v,
  withSpring: (v) => v,
  withSequence: (...v) => v[v.length - 1],
  runOnJS: (fn) => fn,
  cancelAnimation: () => {},
  interpolate: (x) => x,
};
