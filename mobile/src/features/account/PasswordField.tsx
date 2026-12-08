import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text, TextField, TextLink } from "@/components/ui";

type Props = { label?: string; value: string; onChangeText(value: string): void; error?: string; isNew?: boolean; onSubmitEditing?(): void };

export function PasswordField({ label = "Password", value, onChangeText, error, isNew, onSubmitEditing }: Props) {
  const [shown, setShown] = useState(false);
  return (
    <View style={styles.wrap}>
      <TextField
        label={label}
        value={value}
        onChangeText={onChangeText}
        error={error}
        secureTextEntry={!shown}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={isNew ? "new-password" : "current-password"}
        textContentType={isNew ? "newPassword" : "password"}
        returnKeyType="go"
        onSubmitEditing={onSubmitEditing}
      />
      <View style={styles.row}>
        {isNew && !error ? (
          <Text variant="caption" color="text2" style={styles.hint}>
            At least 8 characters.
          </Text>
        ) : (
          <View />
        )}
        <TextLink label={shown ? "Hide password" : "Show password"} onPress={() => setShown((s) => !s)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 0 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: -4 },
  hint: { flexShrink: 1, fontSize: 13 },
});
