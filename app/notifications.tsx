import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Linking, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { Screen } from "@/components/Screen";
import { StateView } from "@/components/StateView";
import { getEnvironment } from "@/config/env";
import { formatDateTime } from "@/lib/format";
import { getNotifications, markNotificationRead } from "@/services/chat";
import { colors, radius, spacing, type } from "@/theme/tokens";

export default function NotificationsScreen() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["notifications"], queryFn: getNotifications });
  const markRead = useMutation({ mutationFn: markNotificationRead, onSuccess: () => void client.invalidateQueries({ queryKey: ["notifications"] }) });
  if (query.isLoading) return <StateView kind="loading" />;
  if (query.isError) return <StateView kind="error" onRetry={() => void query.refetch()} />;
  return <Screen scroll refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />}><Text style={styles.eyebrow}>MY UPDATES</Text><Text style={styles.title}>알림</Text>{query.data?.length ? query.data.map((item) => <Pressable key={item.id} onPress={() => { if (!item.readAt) markRead.mutate(item.id); }} style={[styles.card, !item.readAt && styles.unread]}><View style={styles.top}><View style={styles.icon}><MaterialCommunityIcons name="bell-outline" size={21} color={colors.brand} /></View><View style={styles.body}>{item.title ? <Text style={styles.cardTitle}>{item.title}</Text> : null}<Text style={styles.message}>{item.body}</Text><Text style={styles.time}>{formatDateTime(item.createdAt)}</Text>{item.actionLabel && item.actionUrl ? <Pressable onPress={() => { if (!item.readAt) markRead.mutate(item.id); void Linking.openURL(`${getEnvironment().webUrl}${item.actionUrl}`); }}><Text style={styles.action}>{item.actionLabel} →</Text></Pressable> : null}</View>{!item.readAt ? <View style={styles.dot} /> : null}</View></Pressable>) : <StateView kind="empty" title="새 알림이 없어요" />}</Screen>;
}

const styles = StyleSheet.create({ eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5, marginTop: spacing.md }, title: { color: colors.ink, fontSize: type.title, fontWeight: "900", marginTop: spacing.xs, marginBottom: spacing.xl }, card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md }, unread: { backgroundColor: colors.brandSoft, borderColor: "#f2b8a7" }, top: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md }, icon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }, body: { flex: 1 }, cardTitle: { color: colors.ink, fontSize: type.body, fontWeight: "900", marginBottom: spacing.xs }, message: { color: colors.ink, fontSize: type.detail, lineHeight: 21 }, time: { color: colors.muted, fontSize: 10, marginTop: spacing.sm }, action: { color: colors.brand, fontSize: type.detail, fontWeight: "900", marginTop: spacing.md }, dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brand } });

