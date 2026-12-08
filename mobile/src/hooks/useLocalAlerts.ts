import { useCallback } from "react";

export type LocalAlertType = "success" | "warning" | "danger" | "info";

type LocalAlertNotifier = (type: LocalAlertType, title: string, body: string) => Promise<void>;

export const useLocalAlerts = () => {
  const notify = useCallback<LocalAlertNotifier>(async () => undefined, []);
  return { notify };
};
