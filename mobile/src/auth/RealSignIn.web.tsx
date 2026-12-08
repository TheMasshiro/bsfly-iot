import { useClerk } from "@clerk/expo";
import { Button } from "@/components/ui";

export function RealSignIn({ disabled }: { disabled: boolean }) {
  const clerk = useClerk() as unknown as { openSignIn(): void };
  return <Button kind="primary" block label="Sign in" disabled={disabled} onPress={() => clerk.openSignIn()} />;
}
