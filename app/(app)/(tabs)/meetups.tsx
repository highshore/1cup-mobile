import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StateView } from "@/components/StateView";
import { formatDateTime } from "@/lib/format";
import { getMeetups } from "@/services/meetups";
import { colors, radius, spacing, type } from "@/theme/tokens";

export default function MeetupsScreen() {
  const query = useQuery({ queryKey: ["meetups"], queryFn: getMeetups });
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />}
        ListHeaderComponent={<View style={styles.header}><Text style={styles.eyebrow}>COMMUNITY</Text><Text style={styles.title}>함께 말하는 시간</Text><Text style={styles.subtitle}>다가오는 영어 한잔 밋업을 확인하고 참여하세요.</Text></View>}
        renderItem={({ item }) => (
          <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]} onPress={() => router.push({ pathname: "/meetup/[id]", params: { id: item.id } })}>
            {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.image} /> : null}
            <View style={styles.cardBody}>
              <Text style={styles.date}>{formatDateTime(item.dateTime)}</Text>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <View style={styles.meta}><MaterialCommunityIcons name="map-marker-outline" size={18} color={colors.muted} /><Text style={styles.metaText}>{item.locationName || "장소 안내 예정"}</Text></View>
              <View style={styles.meta}><MaterialCommunityIcons name="account-group-outline" size={18} color={colors.muted} /><Text style={styles.metaText}>{item.currentParticipants}{item.maxParticipants ? ` / ${item.maxParticipants}` : ""}명</Text></View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={query.isLoading ? <StateView kind="loading" /> : query.isError ? <StateView kind="error" onRetry={() => void query.refetch()} /> : <StateView kind="empty" title="예정된 밋업이 없어요" />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, list: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { paddingTop: spacing.md, marginBottom: spacing.xl }, eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5 },
  title: { color: colors.ink, fontSize: type.title, fontWeight: "900", marginTop: spacing.sm }, subtitle: { color: colors.muted, fontSize: type.body, lineHeight: 23, marginTop: spacing.sm },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, overflow: "hidden", marginBottom: spacing.lg }, pressed: { opacity: 0.8 },
  image: { width: "100%", height: 165, backgroundColor: colors.line }, cardBody: { padding: spacing.lg }, date: { color: colors.brand, fontSize: type.caption, fontWeight: "900" },
  cardTitle: { color: colors.ink, fontSize: type.heading, fontWeight: "900", marginTop: spacing.sm, marginBottom: spacing.md }, meta: { flexDirection: "row", gap: spacing.sm, alignItems: "center", marginTop: spacing.xs }, metaText: { color: colors.muted, fontSize: type.detail }
});
