import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

export async function saveFile(
  content: string,
  filename: string,
  mimeType: string,
  encoding: "utf8" | "base64" = "utf8",
): Promise<void> {
  const uri = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(uri, content, {
    encoding: encoding === "base64" ? FileSystem.EncodingType.Base64 : FileSystem.EncodingType.UTF8,
  });
  await Sharing.shareAsync(uri, { mimeType });
}
