import { Component, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, Text } from "@/components/ui";

type State = { error: Error | null; key: number };

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null, key: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  reset = () => this.setState((s) => ({ error: null, key: s.key + 1 }));

  render() {
    if (this.state.error) return <ErrorFallback error={this.state.error} onReset={this.reset} />;
    return <View key={this.state.key} style={styles.fill}>{this.props.children}</View>;
  }
}

function ErrorFallback({ error, onReset }: { error: Error; onReset(): void }) {
  return (
    <View style={styles.wrap}>
      <Icon name="alert-circle-outline" size={40} color="crit" />
      <Text accessibilityRole="header" style={styles.title}>
        Something went wrong
      </Text>
      <Text color="text2">An unexpected error occurred. Please try again.</Text>
      <Text variant="caption" color="text2" style={styles.code}>
        {error.message}
      </Text>
      <Button kind="primary" icon="refresh-outline" label="Try again" onPress={onReset} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  wrap: { flex: 1, justifyContent: "center", alignItems: "flex-start", gap: 12, padding: 24, maxWidth: 560, alignSelf: "center", width: "100%" },
  title: { fontFamily: "ArchivoCond-800", fontSize: 28, lineHeight: 30 },
  code: { fontFamily: "Archivo-400" },
});
