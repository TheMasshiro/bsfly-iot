import { Button } from "@/components/ui";
import { env } from "@/config/env";
import { signIn as demoSignIn } from "@/demo/clerk";
import { RealSignIn } from "./RealSignIn";

export function SignInAction({ disabled }: { disabled: boolean }) {
  if (env.demo) return <Button kind="primary" block label="Sign in" disabled={disabled} onPress={demoSignIn} />;
  return <RealSignIn disabled={disabled} />;
}
