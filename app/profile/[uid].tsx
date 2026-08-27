import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Image, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { StateView } from "@/components/StateView";
import { messageFromError } from "@/lib/errors";
import { useAuth } from "@/providers/AuthProvider";
import { getOrCreateDm } from "@/services/chat";
import { getPublicProfile, toggleProfileLike, type PublicProfile } from "@/services/profile";
import { colors, radius, spacing, type } from "@/theme/tokens";

export default function PublicProfileScreen() {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const { user } = useAuth();
  const client = useQueryClient();
  const key = ["public-profile", uid];
  const query = useQuery({ queryKey: key, queryFn: () => getPublicProfile(uid), enabled: Boolean(uid) });
  const like = useMutation({ mutationFn: () => toggleProfileLike(uid), onSuccess: () => void client.invalidateQueries({ queryKey: key }), onError: (cause) => Alert.alert("연결 상태를 변경하지 못했어요", messageFromError(cause)) });
  const message = useMutation({ mutationFn: () => getOrCreateDm(uid), onSuccess: (conversationId) => router.push({ pathname: "/messages/[conversationId]", params: { conversationId } }), onError: (cause) => Alert.alert("대화를 시작하지 못했어요", messageFromError(cause)) });
  if (query.isLoading) return <StateView kind="loading" />;
  if (query.isError || !query.data) return <StateView kind="error" onRetry={() => void query.refetch()} />;
  const profile = query.data;
  const isOwnProfile = user?.uid === uid;

  return <Screen scroll>
    <View style={styles.hero}>
      {profile.photoUrl ? <Image source={{ uri: profile.photoUrl }} style={styles.avatar} /> : <View style={[styles.avatar, styles.fallback]}><MaterialCommunityIcons name="account" size={54} color={colors.brand} /></View>}
      <View style={styles.heroText}>
        <BadgeRow profile={profile} />
        <Text style={styles.name}>{profile.displayName}</Text>
        <Text style={styles.tagline}>{profile.detailsVisible && profile.bio ? profile.bio : "1 Cup English member"}</Text>
      </View>
    </View>

    {!isOwnProfile ? <View style={styles.actions}><Button label={profile.likedByMe ? "좋아요 취소" : "연결하고 싶어요"} variant={profile.likedByMe ? "secondary" : "primary"} loading={like.isPending} onPress={() => like.mutate()} style={styles.action} /><Button label="메시지" variant="secondary" disabled={!profile.isMutual} loading={message.isPending} onPress={() => message.mutate()} style={styles.action} /></View> : null}

    <View style={styles.stats}><Stat value={String(profile.stats.meetupCount)} label="밋업 참여" /><Stat value={profile.stats.averageSpeakingScore !== null ? profile.stats.averageSpeakingScore.toFixed(1) : "—"} label="말하기 점수" /><Stat value={String(profile.stats.speakingReports)} label="말하기 리포트" /><Stat value={memberSince(profile.memberSince)} label="1 CUP 멤버" /></View>

    {profile.detailsVisible ? <View style={styles.detailsCard}><Text style={styles.cardLabel}>MEMBER DETAILS</Text>{profile.work ? <Detail icon="briefcase-outline" value={profile.work} /> : null}{profile.school ? <Detail icon="school-outline" value={profile.school} /> : null}{profile.location ? <Detail icon="map-marker-outline" value={profile.location} /> : null}{profile.interests ? <Detail icon="creation-outline" value={profile.interests} /> : null}{!profile.work && !profile.school && !profile.location && !profile.interests ? <Text style={styles.emptyDetail}>공개한 상세 정보가 없어요.</Text> : null}</View> : <View style={styles.lockedCard}><MaterialCommunityIcons name={profile.isMutual ? "account-multiple-check-outline" : "lock-outline"} size={24} color={profile.isMutual ? colors.success : colors.ink} /><View style={styles.lockedCopy}><Text style={styles.lockedTitle}>{profile.isMutual ? "서로 연결되었습니다" : profile.likesMe ? "이 멤버가 먼저 연결을 요청했어요" : "서로 연결되면 더 알아갈 수 있어요"}</Text><Text style={styles.lockedText}>{profile.isMutual ? "상세 프로필과 메시지를 이용할 수 있어요." : "서로 좋아요를 누르면 상세 프로필과 메시지가 열립니다."}</Text></View></View>}
  </Screen>;
}

function BadgeRow({ profile }: { profile: PublicProfile }) {
  const hasBadge = profile.badges.activeMember || profile.badges.gdgMember || profile.badges.role;
  if (!hasBadge) return <Text style={styles.member}>1 CUP MEMBER</Text>;
  return <View style={styles.badges}>{profile.badges.activeMember ? <Text style={[styles.badge, styles.badgeAccent]}>ACTIVE MEMBER</Text> : null}{profile.badges.gdgMember ? <Text style={[styles.badge, styles.badgeDark]}>GDG</Text> : null}{profile.badges.role ? <Text style={styles.badge}>{profile.badges.role}</Text> : null}</View>;
}

function Stat({ value, label }: { value: string; label: string }) {
  return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>;
}

function Detail({ icon, value }: { icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"]; value: string }) {
  return <View style={styles.detail}><MaterialCommunityIcons name={icon} size={20} color={colors.brand} /><Text style={styles.detailText}>{value}</Text></View>;
}

function memberSince(value: string | null) {
  const year = value ? new Date(value).getFullYear() : null;
  return year ? `${year}` : "—";
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", gap: spacing.lg, marginTop: spacing.lg },
  avatar: { width: 112, height: 112, borderRadius: 56, borderWidth: 3, borderColor: colors.ink, backgroundColor: colors.paper, shadowColor: colors.ink, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 },
  fallback: { alignItems: "center", justifyContent: "center", backgroundColor: colors.brandSoft },
  heroText: { flex: 1, minWidth: 0 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 5, marginBottom: spacing.sm },
  badge: { color: colors.ink, borderWidth: 1.5, borderColor: colors.ink, borderRadius: radius.pill, backgroundColor: colors.surface, overflow: "hidden", paddingHorizontal: 7, paddingVertical: 3, fontSize: 9, fontWeight: "900", letterSpacing: 0.6, textTransform: "uppercase" },
  badgeAccent: { backgroundColor: colors.brandSoft },
  badgeDark: { backgroundColor: colors.ink, color: colors.white },
  member: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.3, marginBottom: spacing.sm },
  name: { color: colors.ink, fontSize: type.title, lineHeight: 31, fontWeight: "900" },
  tagline: { color: colors.muted, fontSize: type.detail, lineHeight: 20, marginTop: spacing.xs },
  actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.xl },
  action: { flex: 1 },
  stats: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.md, marginTop: spacing.xl },
  stat: { width: "47.5%", minHeight: 90, borderWidth: 2, borderColor: colors.ink, borderRadius: radius.md, backgroundColor: colors.surface, padding: spacing.md, shadowColor: colors.ink, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3 },
  statValue: { color: colors.ink, fontSize: type.heading, fontWeight: "900" },
  statLabel: { color: colors.muted, fontSize: 10, lineHeight: 15, fontWeight: "800", marginTop: spacing.xs, letterSpacing: 0.4 },
  detailsCard: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.xl, shadowColor: colors.ink, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 },
  cardLabel: { color: colors.muted, fontSize: 10, fontWeight: "900", letterSpacing: 1.2, marginBottom: spacing.sm },
  detail: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, minHeight: 44 },
  detailText: { color: colors.ink, fontSize: type.detail, fontWeight: "700", flex: 1 },
  emptyDetail: { color: colors.muted, fontSize: type.detail },
  lockedCard: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, backgroundColor: "#fff8dc", borderWidth: 2, borderColor: colors.ink, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.xl, shadowColor: colors.ink, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 },
  lockedCopy: { flex: 1 },
  lockedTitle: { color: colors.ink, fontSize: type.detail, fontWeight: "900" },
  lockedText: { color: colors.muted, fontSize: type.caption, lineHeight: 19, marginTop: 3 }
});
