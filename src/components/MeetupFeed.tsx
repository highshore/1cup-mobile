import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AvatarStack } from "@/components/AvatarStack";
import { StateView } from "@/components/StateView";
import { formatDateTime } from "@/lib/format";
import { getMeetups } from "@/services/meetups";
import { colors, radius, spacing, type } from "@/theme/tokens";
import type { MeetupSummary } from "@/types/domain";

type LocationFilter = "all" | "yeouido" | "anam";

function matchesLocation(meetup: MeetupSummary, filter: LocationFilter) {
  if (filter === "all") return true;
  const place = `${meetup.locationName ?? ""} ${meetup.locationAddress ?? ""}`.toLowerCase();
  return filter === "yeouido" ? place.includes("여의도") || place.includes("yeouido") : place.includes("안암") || place.includes("anam");
}

function meetupStatus(meetup: MeetupSummary) {
  if (!meetup.dateTime) return { label: "일정 안내 예정", past: false };
  return new Date(meetup.dateTime).getTime() < Date.now()
    ? { label: "지난 밋업", past: true }
    : { label: "참여 가능", past: false };
}

export function MeetupFeed() {
  const [filter, setFilter] = useState<LocationFilter>("all");
  const query = useQuery({ queryKey: ["meetups"], queryFn: getMeetups });
  const meetups = useMemo(() => (query.data ?? []).filter((meetup) => matchesLocation(meetup, filter)), [filter, query.data]);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <FlatList
        data={meetups}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <View style={styles.headerCopy}>
                <Text style={styles.eyebrow}>1 CUP MEETUPS</Text>
                <Text style={styles.title}>영어 한잔,{"\n"}같이 할래요?</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="알림" style={styles.iconButton} onPress={() => router.push("/notifications")}>
                <MaterialCommunityIcons name="bell-outline" size={24} color={colors.ink} />
              </Pressable>
            </View>
            <Text style={styles.subtitle}>가장 최근 밋업부터 확인하고, 다음 대화에 참여해 보세요.</Text>
            <View style={styles.filterRow}>
              <Text style={styles.filterLabel}>장소</Text>
              <View style={styles.filterBar}>
                {([
                  ["all", "전체"],
                  ["yeouido", "여의도"],
                  ["anam", "안암"]
                ] as const).map(([value, label]) => (
                  <Pressable key={value} onPress={() => setFilter(value)} style={[styles.filterButton, filter === value && styles.filterButtonActive]}>
                    <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <Text style={styles.sectionTitle}>밋업</Text>
            <Text style={styles.sectionCaption}>최근 일정순</Text>
          </View>
        }
        renderItem={({ item }) => {
          const status = meetupStatus(item);
          return (
            <Pressable
              style={({ pressed }) => [styles.card, status.past && styles.cardPast, pressed && styles.cardPressed]}
              onPress={() => router.push({ pathname: "/meetup/[id]", params: { id: item.id } })}
            >
              {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={[styles.image, status.past && styles.imagePast]} /> : <View style={[styles.image, styles.placeholder, status.past && styles.imagePast]}><MaterialCommunityIcons name="image-outline" size={28} color={colors.muted} /></View>}
              <View style={styles.cardBody}>
                <Text style={[styles.cardTitle, status.past && styles.cardTitlePast]} numberOfLines={2}>{item.title}</Text>
                <View style={styles.meta}><MaterialCommunityIcons name="map-marker-outline" size={16} color={colors.muted} /><Text style={styles.metaText} numberOfLines={1}>{item.locationName || "장소 안내 예정"}</Text></View>
                <View style={styles.meta}><MaterialCommunityIcons name="calendar-blank-outline" size={16} color={colors.muted} /><Text style={styles.metaText} numberOfLines={1}>{formatDateTime(item.dateTime)}</Text></View>
                <View style={styles.bottom}>
                  <AvatarStack attendees={item.attendees} size={28} maxVisible={4} dimmed={status.past} onPressAttendee={(uid) => router.push({ pathname: "/profile/[uid]", params: { uid } })} />
                  <View style={styles.bottomRight}>
                    <Text style={styles.people}>{item.currentParticipants}{item.maxParticipants ? ` / ${item.maxParticipants}` : ""}명</Text>
                    <View style={[styles.status, status.past && styles.statusPast]}><Text style={[styles.statusText, status.past && styles.statusTextPast]} numberOfLines={1}>{status.label}</Text></View>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={query.isLoading ? <StateView kind="loading" /> : query.isError ? <StateView kind="error" onRetry={() => void query.refetch()} /> : <StateView kind="empty" title="밋업이 없어요" message="다른 장소를 선택하거나 나중에 다시 확인해 주세요." />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  list: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { paddingTop: spacing.md, paddingBottom: spacing.md },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.6 },
  title: { color: colors.ink, fontSize: 32, lineHeight: 38, fontWeight: "900", letterSpacing: -1.4, marginTop: spacing.sm },
  subtitle: { color: colors.muted, fontSize: type.body, lineHeight: 23, marginTop: spacing.md, maxWidth: 310 },
  iconButton: { width: 46, height: 46, borderWidth: 2, borderColor: colors.ink, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, shadowColor: colors.ink, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3 },
  filterRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.xl },
  filterLabel: { color: colors.muted, fontSize: type.caption, fontWeight: "800" },
  filterBar: { flexDirection: "row", padding: 3, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.pill, backgroundColor: colors.surface },
  filterButton: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: radius.pill },
  filterButtonActive: { backgroundColor: colors.ink },
  filterText: { color: colors.muted, fontSize: 12, fontWeight: "800" },
  filterTextActive: { color: colors.white },
  sectionTitle: { color: colors.ink, fontSize: type.heading, fontWeight: "900", marginTop: spacing.xl },
  sectionCaption: { color: colors.muted, fontSize: type.caption, fontWeight: "700", marginTop: spacing.xs },
  card: { flexDirection: "row", gap: spacing.md, padding: spacing.md, marginTop: spacing.md, backgroundColor: colors.surface, borderColor: colors.ink, borderWidth: 2, borderRadius: radius.md, shadowColor: colors.ink, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 },
  cardPast: { opacity: 0.6, borderColor: colors.line, shadowColor: colors.line, shadowOffset: { width: 2, height: 2 } },
  cardPressed: { transform: [{ translateX: 1 }, { translateY: 1 }], shadowOffset: { width: 2, height: 2 } },
  image: { width: 88, height: 88, borderRadius: 12, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.ink },
  placeholder: { alignItems: "center", justifyContent: "center", backgroundColor: colors.paper },
  imagePast: { borderColor: colors.line },
  cardBody: { flex: 1, minWidth: 0 },
  cardTitle: { color: colors.ink, fontSize: 16, lineHeight: 21, fontWeight: "900", marginBottom: 5 },
  cardTitlePast: { color: colors.muted },
  meta: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  metaText: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 18 },
  bottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.xs, marginTop: 7, minHeight: 30 },
  bottomRight: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: spacing.xs, minWidth: 0 },
  people: { color: colors.muted, fontSize: 11, fontWeight: "900", flexShrink: 0 },
  status: { borderRadius: radius.pill, backgroundColor: colors.successSoft, paddingHorizontal: 8, paddingVertical: 4 },
  statusPast: { backgroundColor: colors.paper },
  statusText: { color: colors.success, fontSize: 10, fontWeight: "900" },
  statusTextPast: { color: colors.muted }
});
