import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Button, TextField } from "@/components/ui";
import { useSignIn } from "@/auth";
import { AuthShell } from "@/features/account/AuthShell";
import { CodeField } from "@/features/account/CodeField";
import { PasswordField } from "@/features/account/PasswordField";
import { isEmail, noErrors, readAuthError, type AuthErrors } from "@/features/account/authError";

type Step = "email" | "reset";

export default function ForgotPassword() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const { signIn } = useSignIn();
  const [email, setEmail] = useState(params.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<Step>("email");
  const [errors, setErrors] = useState<AuthErrors>(noErrors);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setErrors(noErrors);
    try {
      await work();
    } catch (e) {
      setErrors(readAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const send = () => {
    if (!isEmail(email)) return setErrors({ fields: { email: email.trim() ? "Enter a valid email address." : "Enter your email." }, global: null });
    void run(async () => {
      const created = await signIn.create({ identifier: email.trim() });
      if (created.error) return setErrors(readAuthError(created.error));
      const { error } = await signIn.resetPasswordEmailCode.sendCode();
      if (error) return setErrors(readAuthError(error));
      setCode("");
      setStep("reset");
    });
  };

  const reset = () => {
    const fields: AuthErrors["fields"] = {};
    if (code.length !== 6) fields.code = "Enter the 6-digit code from the email.";
    if (password.length < 8) fields.password = password ? "Use at least 8 characters." : "Choose a new password.";
    if (fields.code || fields.password) return setErrors({ fields, global: null });
    void run(async () => {
      const verified = await signIn.resetPasswordEmailCode.verifyCode({ code });
      if (verified.error) return setErrors(readAuthError(verified.error));
      const { error } = await signIn.resetPasswordEmailCode.submitPassword({ password, signOutOfOtherSessions: true });
      if (error) return setErrors(readAuthError(error));
      if (signIn.status !== "complete") return setErrors({ fields: {}, global: "Your password changed. Sign in with it now." });
      const done = await signIn.finalize();
      if (done.error) return setErrors(readAuthError(done.error));
      router.replace("/dashboard");
    });
  };

  const resend = () =>
    void run(async () => {
      const { error } = await signIn.resetPasswordEmailCode.sendCode();
      if (error) return setErrors(readAuthError(error));
      setNotice("We sent a new code.");
    });

  if (step === "reset") {
    return (
      <AuthShell title="Set a new password" lead={notice ?? `Enter the 6-digit code we sent to ${email.trim()}, then choose a new password.`} error={errors.global} onBack={() => setStep("email")}>
        <CodeField value={code} onChangeText={setCode} error={errors.fields.code} onResend={resend} />
        <PasswordField label="New password" isNew value={password} onChangeText={setPassword} error={errors.fields.password} onSubmitEditing={reset} />
        <Button block label="Save password and sign in" busy={busy} onPress={reset} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset your password" lead="We'll email you a code to set a new one." error={errors.global} back="/sign-in">
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.fields.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="go"
        onSubmitEditing={send}
      />
      <Button block label="Send code" busy={busy} onPress={send} />
    </AuthShell>
  );
}
