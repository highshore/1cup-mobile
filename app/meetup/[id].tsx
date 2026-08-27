import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Alert, Image, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { StateView } from "@/components/StateView";
import { messageFromError } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { useAuth } from "@/providers/AuthProvider";
import { getMeetup, isMeetupParticipant, joinMeetup, leaveMeetup } from "@/services/meetups";
import { colors, radius, spacing, type } from "@/theme/tokens";

export default function MeetupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["meetup", id], queryFn: () => getMeetup(id), enabled: Boolean(id) });
  const participation = useQuery({ queryKey: ["meetup-participation", id, user?.uid], queryFn: () => isMeetupParticipant(id, user!.uid), enabled: Boolean(id && user) });
  const change = useMutation({
    mutationFn: async () => participation.data ? leaveMeetup(id, user!.uid) : joinMeetup(id, user!.uid),
    onSuccess: () => { void participation.refetch(); void client.invalidateQueries({ queryKey: ["meetups"] }); void client.invalidateQueries({ queryKey: ["meetup", id] }); },
    onError: (cause) => Alert.alert("참여 상태를 변경하지 못했어요", messageFromError(cause))
  });
  if (query.isLoading) return <StateView kind="loading" />;
  if (query.isError || !query.data) return <StateView kind="error" onRetry={() => void query.refetch()} />;
  const meetup = query.data;
  const full = meetup.maxParticipants !== null && meetup.currentParticipants >= meetup.maxParticipants;
  return <Screen scroll padded={false}><View>{meetup.imageUrl ? <Image source={{ uri: meetup.imageUrl }} style={styles.hero} /> : <View style={[styles.hero, styles.fallback]}><MaterialCommunityIcons name="account-group-outline" size={58} color={colors.brand} /></View>}<View style={styles.body}><Text style={styles.date}>{formatDateTime(meetup.dateTime)}</Text><Text style={styles.title}>{meetup.title}</Text><View style={styles.info}><View style={styles.infoRow}><MaterialCommunityIcons name="map-marker-outline" size={22} color={colors.brand} /><View><Text style={styles.infoTitle}>{meetup.locationName || "장소 안내 예정"}</Text>{meetup.locationAddress ? <Text style={styles.infoText}>{meetup.locationAddress}</Text> : null}</View></View><View style={styles.infoRow}><MaterialCommunityIcons name="clock-outline" size={22} color={colors.brand} /><Text style={styles.infoTitle}>{meetup.durationMinutes ? `${meetup.durationMinutes}분` : "시간 안내 예정"}</Text></View><View style={styles.infoRow}><MaterialCommunityIcons name="account-multiple-outline" size={22} color={colors.brand} /><Text style={styles.infoTitle}>{meetup.currentParticipants}{meetup.maxParticipants ? ` / ${meetup.maxParticipants}` : ""}명 참여</Text></View></View>{meetup.description ? <><Text style={styles.section}>밋업 소개</Text><Text style={styles.description}>{meetup.description}</Text></> : null}<View style={styles.notice}><MaterialCommunityIcons name="shield-check-outline" size={22} color={colors.info} /><Text style={styles.noticeText}>참여 조건과 정원은 웹과 동일한 구독 상태 및 데이터베이스 정책으로 확인됩니다.</Text></View><Button label={participation.data ? "참여 취소" : full ? "정원이 찼어요" : user?.hasActiveSubscription ? "밋업 참여하기" : "멤버십이 필요해요"} variant={participation.data ? "secondary" : "primary"} disabled={participation.isLoading || (!participation.data && (!user?.hasActiveSubscription || full))} loading={change.isPending} onPress={() => change.mutate()} style={styles.action} /></View></View></Screen>;
}

const styles = StyleSheet.create({
  hero: { width: "100%", height: 260, backgroundColor: colors.line }, fallback: { alignItems: "center", justifyContent: "center", backgroundColor: colors.brandSoft }, body: { padding: spacing.lg }, date: { color: colors.brand, fontSize: type.detail, fontWeight: "900", marginTop: spacing.sm }, title: { color: colors.ink, fontSize: type.title, lineHeight: 33, fontWeight: "900", marginTop: spacing.sm }, info: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, marginTop: spacing.xl, gap: spacing.lg }, infoRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md }, infoTitle: { color: colors.ink, fontSize: type.body, fontWeight: "800" }, infoText: { color: colors.muted, fontSize: type.detail, marginTop: spacing.xs }, section: { color: colors.ink, fontSize: type.heading, fontWeight: "900", marginTop: spacing.xxl }, description: { color: colors.muted, fontSize: type.body, lineHeight: 26, marginTop: spacing.md }, notice: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, backgroundColor: "#edf3ff", borderRadius: radius.md, padding: spacing.md, marginTop: spacing.xl }, noticeText: { flex: 1, color: colors.info, fontSize: type.caption, lineHeight: 19 }, action: { marginTop: spacing.xl }
});

