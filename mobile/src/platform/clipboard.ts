import * as Clipboard from "expo-clipboard";

export const copyText = async (text: string): Promise<void> => {
  await Clipboard.setStringAsync(text);
};
