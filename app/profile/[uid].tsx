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
import { getPublicProfile, toggleProfileLike } from "@/services/profile";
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
  return <Screen scroll><View style={styles.center}>{profile.photoUrl ? <Image source={{ uri: profile.photoUrl }} style={styles.avatar} /> : <View style={[styles.avatar, styles.fallback]}><MaterialCommunityIcons name="account" size={55} color={colors.brand} /></View>}<Text style={styles.name}>{profile.displayName}</Text><Text style={styles.member}>1 CUP MEMBER</Text></View>{user?.uid !== uid ? <View style={styles.actions}><Button label={profile.likedByMe ? "좋아요 취소" : "연결하고 싶어요"} variant={profile.likedByMe ? "secondary" : "primary"} loading={like.isPending} onPress={() => like.mutate()} style={styles.action} /><Button label="메시지" variant="secondary" disabled={!profile.isMutual} loading={message.isPending} onPress={() => message.mutate()} style={styles.action} /></View> : null}<View style={styles.status}><MaterialCommunityIcons name={profile.isMutual ? "account-multiple-check-outline" : "lock-outline"} size={24} color={profile.isMutual ? colors.success : colors.muted} /><Text style={styles.statusText}>{profile.isMutual ? "서로 연결되었습니다. 상세 프로필과 메시지를 이용할 수 있어요." : profile.likesMe ? "이 멤버가 먼저 연결을 요청했어요." : "서로 좋아요를 누르면 상세 프로필과 메시지가 열립니다."}</Text></View></Screen>;
}

const styles = StyleSheet.create({ center: { alignItems: "center", paddingVertical: spacing.xxl }, avatar: { width: 116, height: 116, borderRadius: 40 }, fallback: { alignItems: "center", justifyContent: "center", backgroundColor: colors.brandSoft }, name: { color: colors.ink, fontSize: type.title, fontWeight: "900", marginTop: spacing.lg }, member: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.4, marginTop: spacing.xs }, actions: { flexDirection: "row", gap: spacing.md }, action: { flex: 1 }, status: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.xl }, statusText: { flex: 1, color: colors.muted, fontSize: type.detail, lineHeight: 21 } });

