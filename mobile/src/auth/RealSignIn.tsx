import { useState } from "react";
import { useHostedAuth } from "@clerk/expo/hosted-auth";
import { Button, useToast } from "@/components/ui";

export function RealSignIn({ disabled }: { disabled: boolean }) {
  const { startHostedAuth } = useHostedAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try {
      await startHostedAuth({ mode: "sign-in" });
    } catch {
      toast.show("Sign-in did not finish. Try again.", "crit");
    } finally {
      setBusy(false);
    }
  };
  return <Button kind="primary" block label="Sign in" disabled={disabled} busy={busy} onPress={() => void start()} />;
}
