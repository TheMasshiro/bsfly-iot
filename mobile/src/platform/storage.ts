import AsyncStorage from "@react-native-async-storage/async-storage";

const memory = new Map<string, string>();

export const storage = {
  async hydrate(prefixes: string[]): Promise<void> {
    const all = await AsyncStorage.getAllKeys();
    const keys = all.filter((k) => prefixes.some((p) => k.startsWith(p)));
    const pairs = await AsyncStorage.multiGet(keys);
    for (const [k, v] of pairs) if (v !== null) memory.set(k, v);
  },
  getItem(key: string): string | null {
    return memory.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    memory.set(key, value);
    AsyncStorage.setItem(key, value).catch(() => undefined);
  },
  removeItem(key: string): void {
    memory.delete(key);
    AsyncStorage.removeItem(key).catch(() => undefined);
  },
  keys(): string[] {
    return [...memory.keys()];
  },
};
