import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { saveFile } from "@/platform/saveFile.native";

jest.mock("expo-file-system/legacy", () => ({
  cacheDirectory: "file:///cache/",
  writeAsStringAsync: jest.fn(async () => undefined),
  EncodingType: { UTF8: "utf8", Base64: "base64" },
}));

jest.mock("expo-sharing", () => ({
  shareAsync: jest.fn(async () => undefined),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

test("writes the file into the cache directory and shares it", async () => {
  await saveFile("a,b", "backup.csv", "text/csv");

  expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
    "file:///cache/backup.csv",
    "a,b",
    expect.objectContaining({ encoding: "utf8" }),
  );
  expect(Sharing.shareAsync).toHaveBeenCalledWith("file:///cache/backup.csv", { mimeType: "text/csv" });
});

test("base64 content is written with base64 encoding", async () => {
  await saveFile("aGk=", "image.bin", "application/octet-stream", "base64");

  expect(FileSystem.writeAsStringAsync).toHaveBeenCalledWith(
    "file:///cache/image.bin",
    "aGk=",
    expect.objectContaining({ encoding: "base64" }),
  );
});
