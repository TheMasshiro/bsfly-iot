import { useState } from "react";
import { Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Button, TextField } from "@/components/ui";
import { useSignUp } from "@/auth";
import { AuthShell, FooterLink, OrDivider } from "@/features/account/AuthShell";
import { CodeField } from "@/features/account/CodeField";
import { GoogleButton } from "@/features/account/GoogleButton";
import { PasswordField } from "@/features/account/PasswordField";
import { isEmail, noErrors, readAuthError, type AuthErrors } from "@/features/account/authError";

type Step = "details" | "code";

export default function SignUp() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { signUp } = useSignUp();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<Step>("details");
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
    const { error } = await signUp.finalize();
    if (error) return setErrors(readAuthError(error));
    router.replace("/dashboard");
  };

  const submit = () => {
    const fields: AuthErrors["fields"] = {};
    if (!isEmail(email)) fields.email = email.trim() ? "Enter a valid email address." : "Enter your email.";
    if (password.length < 8) fields.password = password ? "Use at least 8 characters." : "Choose a password.";
    if (fields.email || fields.password) return setErrors({ fields, global: null });
    void run(async () => {
      const { error } = await signUp.password({
        emailAddress: email.trim(),
        password,
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
      });
      if (error) return setErrors(readAuthError(error));
      if (signUp.status === "complete") return finish();
      const sent = await signUp.verifications.sendEmailCode();
      if (sent.error) return setErrors(readAuthError(sent.error));
      setCode("");
      setStep("code");
    });
  };

  const verify = () => {
    if (code.length !== 6) return setErrors({ fields: { code: "Enter the 6-digit code from the email." }, global: null });
    void run(async () => {
      const { error } = await signUp.verifications.verifyEmailCode({ code });
      if (error) return setErrors(readAuthError(error));
      if (signUp.status === "complete") return finish();
      setErrors({ fields: {}, global: "Your account isn't finished yet. Go back and check your details." });
    });
  };

  const resend = () =>
    void run(async () => {
      const { error } = await signUp.verifications.sendEmailCode();
      if (error) return setErrors(readAuthError(error));
      setNotice("We sent a new code.");
    });

  if (step === "code") {
    return (
      <AuthShell title="Confirm your email" lead={notice ?? `We sent a 6-digit code to ${email.trim()}.`} error={errors.global} onBack={() => setStep("details")}>
        <CodeField value={code} onChangeText={setCode} error={errors.fields.code} onResend={resend} onSubmitEditing={verify} />
        <Button block label="Create account" busy={busy} onPress={verify} />
      </AuthShell>
    );
  }

  const pair = width >= 420;
  return (
    <AuthShell title="Create an account" lead="You'll use this to watch and control your drawers." error={errors.global}>
      <View style={[styles.names, pair && styles.namesPair]}>
        <View style={pair ? styles.half : undefined}>
          <TextField label="First name" value={firstName} onChangeText={setFirstName} error={errors.fields.firstName} autoComplete="given-name" textContentType="givenName" returnKeyType="next" />
        </View>
        <View style={pair ? styles.half : undefined}>
          <TextField label="Last name" value={lastName} onChangeText={setLastName} error={errors.fields.lastName} autoComplete="family-name" textContentType="familyName" returnKeyType="next" />
        </View>
      </View>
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
      <PasswordField isNew value={password} onChangeText={setPassword} error={errors.fields.password} onSubmitEditing={submit} />
      {Platform.OS === "web" && <View nativeID="clerk-captcha" />}
      <Button block label="Continue" busy={busy} onPress={submit} />
      <OrDivider />
      <GoogleButton onError={(message) => setErrors({ fields: {}, global: message })} />
      <FooterLink prompt="Already have an account?" label="Sign in" onPress={() => router.replace("/sign-in")} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  names: { gap: 16 },
  namesPair: { flexDirection: "row" },
  half: { flex: 1, minWidth: 0 },
});
