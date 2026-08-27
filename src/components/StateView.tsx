import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { colors, spacing, type } from "@/theme/tokens";

interface StateViewProps {
  kind: "loading" | "empty" | "error";
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function StateView({ kind, title, message, onRetry }: StateViewProps) {
  return (
    <View style={styles.container}>
      {kind === "loading" ? (
        <ActivityIndicator size="large" color={colors.brand} />
      ) : (
        <MaterialCommunityIcons
          name={kind === "error" ? "alert-circle-outline" : "inbox-outline"}
          size={42}
          color={kind === "error" ? colors.danger : colors.muted}
        />
      )}
      <Text style={styles.title}>{title ?? (kind === "error" ? "불러오지 못했어요" : kind === "empty" ? "아직 내용이 없어요" : "불러오는 중")}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {kind === "error" && onRetry ? <Button label="다시 시도" variant="secondary" onPress={onRetry} style={styles.button} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minHeight: 280, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  title: { marginTop: spacing.md, color: colors.ink, fontSize: type.heading, fontWeight: "800", textAlign: "center" },
  message: { marginTop: spacing.sm, color: colors.muted, fontSize: type.detail, lineHeight: 21, textAlign: "center" },
  button: { marginTop: spacing.lg, minWidth: 140 }
});

