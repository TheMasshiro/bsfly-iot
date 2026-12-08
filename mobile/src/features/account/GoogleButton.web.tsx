import { useState } from "react";
import { Button } from "@/components/ui";
import { useSignIn } from "@/auth";
import { readAuthError } from "./authError";

export function GoogleButton({ onError }: { onError(message: string): void }) {
  const { signIn } = useSignIn();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const origin = window.location.origin;
    const { error } = await signIn.sso({ strategy: "oauth_google", redirectUrl: origin + "/dashboard", redirectCallbackUrl: origin + "/sso-callback" });
    if (error) {
      onError(readAuthError(error).global ?? "Google sign-in didn't start. Try again.");
      setBusy(false);
    }
  };
  return <Button kind="outline" block icon="logo-google" label="Continue with Google" busy={busy} onPress={() => void go()} />;
}
