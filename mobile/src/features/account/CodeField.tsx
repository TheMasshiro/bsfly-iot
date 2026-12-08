import { StyleSheet, View } from "react-native";
import { TextField, TextLink } from "@/components/ui";

type Props = { value: string; onChangeText(value: string): void; error?: string; onResend(): void; onSubmitEditing?(): void };

export function CodeField({ value, onChangeText, error, onResend, onSubmitEditing }: Props) {
  return (
    <View>
      <TextField
        label="6-digit code"
        value={value}
        onChangeText={(v) => onChangeText(v.replace(/\D/g, "").slice(0, 6))}
        error={error}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        returnKeyType="go"
        onSubmitEditing={onSubmitEditing}
      />
      <View style={styles.resend}>
        <TextLink label="Send a new code" onPress={onResend} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  resend: { marginTop: -4 },
});
