import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { StateView } from "@/components/StateView";
import { getConnections } from "@/services/profile";
import { colors, radius, spacing, type } from "@/theme/tokens";

export default function ConnectionsScreen() {
  const query = useQuery({ queryKey: ["connections"], queryFn: getConnections });
  return <FlatList style={styles.page} data={query.data ?? []} keyExtractor={(item) => item.uid} contentContainerStyle={styles.list} refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />} ListHeaderComponent={<View style={styles.header}><Text style={styles.eyebrow}>MY NETWORK</Text><Text style={styles.title}>서로 연결된 멤버</Text><Text style={styles.subtitle}>서로 좋아요를 누른 멤버와 메시지를 나눌 수 있어요.</Text></View>} renderItem={({ item }) => <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={() => router.push({ pathname: "/profile/[uid]", params: { uid: item.uid } })}>{item.photoUrl ? <Image source={{ uri: item.photoUrl }} style={styles.avatar} /> : <View style={[styles.avatar, styles.fallback]}><MaterialCommunityIcons name="account" size={27} color={colors.brand} /></View>}<View style={styles.body}><Text style={styles.name}>{item.displayName}</Text><Text style={styles.meta}>1 Cup connection</Text></View><MaterialCommunityIcons name="chevron-right" size={23} color={colors.muted} /></Pressable>} ListEmptyComponent={query.isLoading ? <StateView kind="loading" /> : query.isError ? <StateView kind="error" onRetry={() => void query.refetch()} /> : <StateView kind="empty" title="아직 연결된 멤버가 없어요" />} />;
}

const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: colors.canvas }, list: { flexGrow: 1, padding: spacing.lg }, header: { marginBottom: spacing.xl }, eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5 }, title: { color: colors.ink, fontSize: type.title, fontWeight: "900", marginTop: spacing.xs }, subtitle: { color: colors.muted, fontSize: type.detail, lineHeight: 21, marginTop: spacing.sm }, card: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md }, pressed: { opacity: 0.8 }, avatar: { width: 56, height: 56, borderRadius: 20 }, fallback: { alignItems: "center", justifyContent: "center", backgroundColor: colors.brandSoft }, body: { flex: 1 }, name: { color: colors.ink, fontSize: type.body, fontWeight: "900" }, meta: { color: colors.muted, fontSize: type.caption, marginTop: spacing.xs } });

