import NetInfo, { NetInfoState } from "@react-native-community/netinfo";

let online = true;
const listeners = new Set<(online: boolean) => void>();

const apply = (state: Pick<NetInfoState, "isConnected">) => {
  const next = state.isConnected !== false;
  if (next === online) return;
  online = next;
  listeners.forEach((listener) => listener(next));
};

NetInfo.addEventListener(apply);
NetInfo.fetch().then(apply);

export const network = {
  isOnline: (): boolean => online,
  subscribe(listener: (online: boolean) => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
