import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { useAuth } from "@/providers/AuthProvider";
import { colors, radius, spacing, type } from "@/theme/tokens";

const items = [
  { label: "내 네트워크", icon: "account-multiple-outline" as const, onPress: () => router.push("/profile/connections") },
  { label: "알림", icon: "bell-outline" as const, onPress: () => router.push("/notifications") },
  { label: "의견 보내기", icon: "message-alert-outline" as const, onPress: () => router.push("/feedback") }
];

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  return (
    <Screen scroll>
      <Text style={styles.eyebrow}>MY 1 CUP</Text>
      <Text style={styles.title}>프로필</Text>
      <View style={styles.profileCard}>
        {user?.photoUrl ? <Image source={{ uri: user.photoUrl }} style={styles.avatar} /> : <View style={[styles.avatar, styles.fallback]}><MaterialCommunityIcons name="account" size={40} color={colors.brand} /></View>}
        <View style={styles.identity}><Text style={styles.name}>{user?.displayName || "1 Cup Member"}</Text><Text style={styles.contact}>{user?.phoneNumber || user?.email || "연결된 계정"}</Text></View>
      </View>
      <View style={[styles.entitlement, user?.hasActiveSubscription && styles.activeEntitlement]}><MaterialCommunityIcons name={user?.hasActiveSubscription ? "check-decagram" : "information-outline"} size={26} color={user?.hasActiveSubscription ? colors.success : colors.info} /><View style={styles.entitlementBody}><Text style={styles.entitlementTitle}>{user?.hasActiveSubscription ? "멤버십 이용 중" : "기본 회원"}</Text><Text style={styles.entitlementText}>{user?.hasActiveSubscription ? "웹과 모바일에서 같은 구독 혜택을 이용합니다." : "구독 구매와 관리는 현재 웹에서 제공됩니다."}</Text></View></View>
      <View style={styles.menu}>{items.map((item) => <Pressable key={item.label} style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]} onPress={item.onPress}><MaterialCommunityIcons name={item.icon} size={23} color={colors.ink} /><Text style={styles.menuLabel}>{item.label}</Text><MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} /></Pressable>)}</View>
      <Button label="로그아웃" variant="secondary" onPress={() => void logout()} style={styles.logout} />
      <Text style={styles.version}>1 Cup English mobile · v0.1.0</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5, marginTop: spacing.md }, title: { color: colors.ink, fontSize: type.title, fontWeight: "900", marginTop: spacing.xs, marginBottom: spacing.xl },
  profileCard: { flexDirection: "row", alignItems: "center", gap: spacing.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.lg }, avatar: { width: 68, height: 68, borderRadius: 24 }, fallback: { backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }, identity: { flex: 1 }, name: { color: colors.ink, fontSize: type.heading, fontWeight: "900" }, contact: { color: colors.muted, fontSize: type.detail, marginTop: spacing.xs },
  entitlement: { flexDirection: "row", gap: spacing.md, backgroundColor: "#edf3ff", borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.md }, activeEntitlement: { backgroundColor: colors.successSoft }, entitlementBody: { flex: 1 }, entitlementTitle: { color: colors.ink, fontSize: type.body, fontWeight: "900" }, entitlementText: { color: colors.muted, fontSize: type.caption, lineHeight: 18, marginTop: spacing.xs },
  menu: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, overflow: "hidden", marginTop: spacing.xl }, menuItem: { minHeight: 58, flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line }, pressed: { backgroundColor: colors.brandSoft }, menuLabel: { flex: 1, color: colors.ink, fontSize: type.body, fontWeight: "700" }, logout: { marginTop: spacing.xl }, version: { color: colors.muted, fontSize: type.caption, textAlign: "center", marginTop: spacing.lg }
});
