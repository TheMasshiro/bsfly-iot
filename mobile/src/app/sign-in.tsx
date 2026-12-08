import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Button, TextField, TextLink } from "@/components/ui";
import { useSignIn } from "@/auth";
import { AuthShell, FooterLink, OrDivider } from "@/features/account/AuthShell";
import { CodeField } from "@/features/account/CodeField";
import { GoogleButton } from "@/features/account/GoogleButton";
import { PasswordField } from "@/features/account/PasswordField";
import { isEmail, noErrors, readAuthError, type AuthErrors } from "@/features/account/authError";

type Step = "password" | "code";

export default function SignIn() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const { signIn } = useSignIn();
  const [email, setEmail] = useState(params.email ?? "");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<Step>("password");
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

  const finish = async () => {
    const { error } = await signIn.finalize();
    if (error) return setErrors(readAuthError(error));
    router.replace("/dashboard");
  };

  const submit = () => {
    const fields: AuthErrors["fields"] = {};
    if (!isEmail(email)) fields.email = email.trim() ? "Enter a valid email address." : "Enter your email.";
    if (!password) fields.password = "Enter your password.";
    if (fields.email || fields.password) return setErrors({ fields, global: null });
    void run(async () => {
      const { error } = await signIn.password({ emailAddress: email.trim(), password });
      if (error) return setErrors(readAuthError(error));
      if (signIn.status === "complete") return finish();
      if (signIn.status === "needs_second_factor" || signIn.status === "needs_client_trust") {
        const sent = await signIn.mfa.sendEmailCode();
        if (sent.error) return setErrors(readAuthError(sent.error));
        setCode("");
        setStep("code");
        return;
      }
      setErrors({ fields: {}, global: "This account needs a sign-in step the app doesn't support yet." });
    });
  };

  const verify = () => {
    if (code.length !== 6) return setErrors({ fields: { code: "Enter the 6-digit code from the email." }, global: null });
    void run(async () => {
      const { error } = await signIn.mfa.verifyEmailCode({ code });
      if (error) return setErrors(readAuthError(error));
      if (signIn.status === "complete") return finish();
      setErrors({ fields: {}, global: "That didn't finish signing you in. Try again." });
    });
  };

  const resend = () =>
    void run(async () => {
      const { error } = await signIn.mfa.sendEmailCode();
      if (error) return setErrors(readAuthError(error));
      setNotice("We sent a new code.");
    });

  if (step === "code") {
    return (
      <AuthShell title="Check your email" lead={notice ?? `We sent a 6-digit code to ${email.trim()}. It confirms it's you on this device.`} error={errors.global} onBack={() => setStep("password")}>
        <CodeField value={code} onChangeText={setCode} error={errors.fields.code} onResend={resend} onSubmitEditing={verify} />
        <Button block label="Verify and sign in" busy={busy} onPress={verify} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Sign in" lead="Use the email and password you signed up with." error={errors.global}>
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
        returnKeyType="next"
      />
      <PasswordField value={password} onChangeText={setPassword} error={errors.fields.password} onSubmitEditing={submit} />
      <Button block label="Sign in" busy={busy} onPress={submit} />
      <TextLink label="Forgot your password?" onPress={() => router.push({ pathname: "/forgot-password", params: email.trim() ? { email: email.trim() } : {} })} />
      <OrDivider />
      <GoogleButton onError={(message) => setErrors({ fields: {}, global: message })} />
      <FooterLink prompt="New here?" label="Create an account" onPress={() => router.replace("/sign-up")} />
    </AuthShell>
  );
}
