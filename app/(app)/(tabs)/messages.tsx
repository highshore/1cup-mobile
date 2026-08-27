import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StateView } from "@/components/StateView";
import { formatDateTime } from "@/lib/format";
import { getConversations } from "@/services/chat";
import { colors, radius, spacing, type } from "@/theme/tokens";

export default function MessagesScreen() {
  const query = useQuery({ queryKey: ["conversations"], queryFn: getConversations });
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => item.conversationId}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />}
        ListHeaderComponent={<View style={styles.header}><Text style={styles.eyebrow}>NETWORK</Text><Text style={styles.title}>메시지</Text></View>}
        renderItem={({ item }) => <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => router.push({ pathname: "/messages/[conversationId]", params: { conversationId: item.conversationId } })}>{item.photoUrl ? <Image source={{ uri: item.photoUrl }} style={styles.avatar} /> : <View style={[styles.avatar, styles.fallback]}><MaterialCommunityIcons name={item.type === "system" ? "bell-outline" : "account-outline"} size={25} color={colors.brand} /></View>}<View style={styles.body}><View style={styles.top}><Text style={styles.name}>{item.displayName}</Text><Text style={styles.time}>{item.lastMessageAt ? formatDateTime(item.lastMessageAt) : ""}</Text></View><Text numberOfLines={1} style={styles.message}>{item.lastMessage || "대화를 시작해보세요."}</Text></View></Pressable>}
        ListEmptyComponent={query.isLoading ? <StateView kind="loading" /> : query.isError ? <StateView kind="error" onRetry={() => void query.refetch()} /> : <StateView kind="empty" title="아직 메시지가 없어요" message="서로 연결된 멤버의 프로필에서 대화를 시작할 수 있어요." />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, list: { flexGrow: 1, padding: spacing.lg }, header: { paddingTop: spacing.md, marginBottom: spacing.xl }, eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5 }, title: { color: colors.ink, fontSize: type.title, fontWeight: "900", marginTop: spacing.xs },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md }, pressed: { opacity: 0.8 }, avatar: { width: 54, height: 54, borderRadius: 20 }, fallback: { backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }, body: { flex: 1 }, top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm }, name: { color: colors.ink, fontSize: type.body, fontWeight: "900", flex: 1 }, time: { color: colors.muted, fontSize: 10 }, message: { color: colors.muted, fontSize: type.detail, marginTop: spacing.xs }
});

