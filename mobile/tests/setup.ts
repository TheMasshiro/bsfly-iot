jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("@react-native-community/netinfo", () => require("@react-native-community/netinfo/jest/netinfo-mock.js"));
jest.mock("react-native-reanimated", () => require("./mocks/reanimated"));
jest.mock("mqtt", () => require("../src/demo/mqtt"));
jest.mock("@clerk/expo", () => require("../src/demo/clerk"));
jest.mock("@clerk/expo/hosted-auth", () => ({ useHostedAuth: () => ({ startHostedAuth: jest.fn() }) }));
