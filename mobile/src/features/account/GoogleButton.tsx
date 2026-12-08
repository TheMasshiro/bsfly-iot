import { useState } from "react";
import { Button } from "@/components/ui";
import { useSSO } from "@/auth";
import { readAuthError } from "./authError";

export function GoogleButton({ onError }: { onError(message: string): void }) {
  const { startSSOFlow } = useSSO();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const { createdSessionId } = await startSSOFlow({ strategy: "oauth_google" });
      if (!createdSessionId) setBusy(false);
    } catch (e) {
      onError(readAuthError(e).global ?? "Google sign-in didn't finish. Try again.");
      setBusy(false);
    }
  };
  return <Button kind="outline" block icon="logo-google" label="Continue with Google" busy={busy} onPress={() => void go()} />;
}
