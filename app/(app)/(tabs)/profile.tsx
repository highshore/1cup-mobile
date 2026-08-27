import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { StateView } from "@/components/StateView";
import { useAuth } from "@/providers/AuthProvider";
import { getMyProfile, updateProfile } from "@/services/profile";
import { colors, radius, spacing, type } from "@/theme/tokens";

const items = [
  { label: "내 네트워크", icon: "account-multiple-outline" as const, onPress: () => router.push("/profile/connections") },
  { label: "알림", icon: "bell-outline" as const, onPress: () => router.push("/notifications") },
  { label: "의견 보내기", icon: "message-alert-outline" as const, onPress: () => router.push("/feedback") }
];

export default function ProfileScreen() {
  const { user, logout, refreshProfile } = useAuth();
  const client = useQueryClient();
  const profile = useQuery({ queryKey: ["my-profile"], queryFn: getMyProfile, enabled: Boolean(user) });
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ displayName: "", bio: "", work: "", school: "", nationality: "", interests: "", profilePublic: true });

  useEffect(() => {
    if (!profile.data) return;
    setForm({ displayName: profile.data.displayName, bio: profile.data.bio, work: profile.data.work, school: profile.data.school, nationality: profile.data.nationality, interests: profile.data.interests, profilePublic: profile.data.profilePublic });
  }, [profile.data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!profile.data) return;
      await updateProfile(profile.data.uid, {
        display_name: form.displayName.trim(),
        bio: form.bio.trim(),
        work: form.work.trim(),
        school: form.school.trim(),
        nationality: form.nationality.trim(),
        interests: form.interests.trim(),
        profile_public: form.profilePublic
      });
    },
    onSuccess: async () => {
      await refreshProfile();
      await client.invalidateQueries({ queryKey: ["my-profile"] });
      setEditing(false);
    },
    onError: () => Alert.alert("저장하지 못했어요", "잠시 후 다시 시도해 주세요.")
  });

  if (profile.isLoading) return <StateView kind="loading" />;
  if (profile.isError || !profile.data) return <StateView kind="error" message="프로필을 불러오지 못했습니다." onRetry={() => void profile.refetch()} />;
  const data = profile.data;
  const memberSince = data.createdAt ? new Date(data.createdAt).getFullYear() : null;
  const membershipStatus = data.hasActiveSubscription ? (data.billingCancelled ? "결제 중단 예정" : "이용 중") : "기본 회원";

  return (
    <Screen scroll>
      <Text style={styles.eyebrow}>MY 1 CUP</Text>
      <Text style={styles.title}>프로필</Text>
      <View style={styles.profileCard}>
        {data.photoUrl ? <Image source={{ uri: data.photoUrl }} style={styles.avatar} /> : <View style={[styles.avatar, styles.fallback]}><MaterialCommunityIcons name="account" size={42} color={colors.brand} /></View>}
        <View style={styles.identity}><Text style={styles.name}>{data.displayName}</Text>{memberSince ? <Text style={styles.memberSince}>{memberSince}년부터 영어 한잔</Text> : null}<View style={styles.badges}><View style={[styles.badge, data.hasActiveSubscription && styles.activeBadge]}><MaterialCommunityIcons name="check-decagram" size={15} color={data.hasActiveSubscription ? colors.success : colors.muted} /><Text style={[styles.badgeText, data.hasActiveSubscription && styles.activeBadgeText]}>{data.hasActiveSubscription ? "멤버십 이용 중" : "기본 회원"}</Text></View><View style={styles.badge}><MaterialCommunityIcons name="account-circle-outline" size={15} color={colors.muted} /><Text style={styles.badgeText}>{data.accountStatus === "admin" ? "관리자" : data.accountStatus === "leader" ? "리더" : "멤버"}</Text></View></View></View>
      </View>
      <View style={styles.profileActions}><Button label="내 공개 프로필" variant="secondary" onPress={() => router.push({ pathname: "/profile/[uid]", params: { uid: data.uid } })} style={styles.profileAction} /><Button label="내 네트워크" variant="secondary" onPress={() => router.push("/profile/connections")} style={styles.profileAction} /></View>

      <View style={styles.card}><View style={styles.cardTitleRow}><Text style={styles.cardTitle}>내 정보</Text><Pressable onPress={() => setEditing((value) => !value)}><Text style={styles.editLink}>{editing ? "취소" : "수정"}</Text></Pressable></View><Text style={styles.bio}>{data.bio || "나를 소개해 보세요."}</Text><ProfileRow icon="briefcase-outline" label="직업" value={data.work || "미설정"} /><ProfileRow icon="school-outline" label="학교" value={data.school || "미설정"} /><ProfileRow icon="earth" label="국적" value={data.nationality || "미설정"} /><ProfileRow icon="creation-outline" label="관심사" value={data.interests || "미설정"} /></View>

      {editing ? <View style={[styles.card, styles.editCard]}><Text style={styles.cardTitle}>프로필 수정</Text><TextInput value={form.displayName} onChangeText={(displayName) => setForm((current) => ({ ...current, displayName }))} placeholder="이름" style={styles.input} maxLength={40} /><TextInput value={form.bio} onChangeText={(bio) => setForm((current) => ({ ...current, bio }))} placeholder="자기소개" style={[styles.input, styles.textArea]} multiline maxLength={400} /><TextInput value={form.work} onChangeText={(work) => setForm((current) => ({ ...current, work }))} placeholder="직업" style={styles.input} maxLength={80} /><TextInput value={form.school} onChangeText={(school) => setForm((current) => ({ ...current, school }))} placeholder="학교" style={styles.input} maxLength={80} /><TextInput value={form.nationality} onChangeText={(nationality) => setForm((current) => ({ ...current, nationality }))} placeholder="국적" style={styles.input} maxLength={80} /><TextInput value={form.interests} onChangeText={(interests) => setForm((current) => ({ ...current, interests }))} placeholder="관심사 (쉼표로 구분)" style={styles.input} maxLength={160} /><View style={styles.switchRow}><View><Text style={styles.switchTitle}>공개 프로필</Text><Text style={styles.switchNote}>연결된 멤버에게 내 정보를 보여줍니다.</Text></View><Switch value={form.profilePublic} onValueChange={(profilePublic) => setForm((current) => ({ ...current, profilePublic }))} trackColor={{ false: colors.line, true: colors.brand }} /></View><Button label="변경 사항 저장" loading={save.isPending} onPress={() => save.mutate()} /></View> : null}

      <View style={styles.card}><Text style={styles.cardTitle}>멤버십</Text><ProfileRow icon="check-decagram-outline" label="회원 상태" value={membershipStatus} /><ProfileRow icon="calendar-outline" label="가입일" value={data.subscriptionStartDate ? new Date(data.subscriptionStartDate).toLocaleDateString("ko-KR") : "-"} /><ProfileRow icon="calendar-clock-outline" label="다음 결제" value={data.hasActiveSubscription && !data.billingCancelled && data.subscriptionEndDate ? new Date(data.subscriptionEndDate).toLocaleDateString("ko-KR") : data.billingCancelled ? "결제 중단됨" : "-"} /><Text style={styles.membershipNote}>{data.hasActiveSubscription ? "웹과 모바일에서 같은 멤버십 혜택을 이용합니다. 결제 관리는 현재 웹에서 제공됩니다." : "멤버십을 시작하면 밋업과 전체 학습 콘텐츠를 이용할 수 있습니다."}</Text></View>

      <View style={styles.menu}>{items.map((item) => <Pressable key={item.label} style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]} onPress={item.onPress}><MaterialCommunityIcons name={item.icon} size={23} color={colors.ink} /><Text style={styles.menuLabel}>{item.label}</Text><MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} /></Pressable>)}</View>
      <Button label="로그아웃" variant="secondary" onPress={() => void logout()} style={styles.logout} />
      <Text style={styles.version}>1 Cup English mobile · v0.1.0</Text>
    </Screen>
  );
}

function ProfileRow({ icon, label, value }: { icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"]; label: string; value: string }) {
  return <View style={styles.infoRow}><MaterialCommunityIcons name={icon} size={20} color={colors.muted} /><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue} numberOfLines={1}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5, marginTop: spacing.md }, title: { color: colors.ink, fontSize: type.title, fontWeight: "900", marginTop: spacing.xs, marginBottom: spacing.xl },
  profileCard: { flexDirection: "row", alignItems: "center", gap: spacing.lg, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink, borderRadius: radius.lg, padding: spacing.lg, shadowColor: colors.ink, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 }, avatar: { width: 78, height: 78, borderRadius: 26 }, fallback: { backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }, identity: { flex: 1 }, name: { color: colors.ink, fontSize: type.heading, fontWeight: "900" }, memberSince: { color: colors.muted, fontSize: type.caption, marginTop: 3 }, badges: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.sm }, badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.paper }, activeBadge: { backgroundColor: colors.successSoft }, badgeText: { color: colors.muted, fontSize: 11, fontWeight: "800" }, activeBadgeText: { color: colors.success },
  profileActions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg }, profileAction: { flex: 1 }, card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.xl }, editCard: { borderColor: colors.brand, borderWidth: 2 }, cardTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, cardTitle: { color: colors.ink, fontSize: type.heading, fontWeight: "900" }, editLink: { color: colors.brand, fontSize: type.detail, fontWeight: "900" }, bio: { color: colors.muted, fontSize: type.detail, lineHeight: 21, marginTop: spacing.md, marginBottom: spacing.sm }, infoRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 48, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }, infoLabel: { color: colors.muted, fontSize: type.detail, width: 56 }, infoValue: { flex: 1, color: colors.ink, fontSize: type.detail, textAlign: "right", fontWeight: "700" }, input: { color: colors.ink, minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: spacing.md, fontSize: type.body, marginTop: spacing.md, backgroundColor: colors.paper }, textArea: { minHeight: 100, paddingTop: spacing.md, textAlignVertical: "top" }, switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md, marginVertical: spacing.lg }, switchTitle: { color: colors.ink, fontSize: type.detail, fontWeight: "900" }, switchNote: { color: colors.muted, fontSize: type.caption, lineHeight: 17, marginTop: 2, maxWidth: 240 }, membershipNote: { color: colors.muted, backgroundColor: colors.paper, borderRadius: radius.md, padding: spacing.md, fontSize: type.caption, lineHeight: 18, marginTop: spacing.md },
  menu: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, overflow: "hidden", marginTop: spacing.xl }, menuItem: { minHeight: 58, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line }, pressed: { backgroundColor: colors.brandSoft }, menuLabel: { flex: 1, color: colors.ink, fontSize: type.body, fontWeight: "700" }, logout: { marginTop: spacing.xl }, version: { color: colors.muted, fontSize: type.caption, textAlign: "center", marginTop: spacing.lg }
});
