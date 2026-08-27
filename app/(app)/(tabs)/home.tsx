import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ArticleCard } from "@/components/ArticleCard";
import { StateView } from "@/components/StateView";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { getPublishedArticles } from "@/services/articles";
import { colors, spacing, type } from "@/theme/tokens";

export default function HomeScreen() {
  const { user } = useAuth();
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["articles"], queryFn: () => getPublishedArticles(30) });

  useEffect(() => {
    const channel = supabase.channel("mobile-published-articles").on(
      "postgres_changes",
      { event: "*", schema: "public", table: "articles" },
      () => void client.invalidateQueries({ queryKey: ["articles"] })
    ).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [client]);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.eyebrow}>1 CUP ENGLISH</Text>
                <Text style={styles.title}>{user?.displayName ? `${user.displayName}님,` : "오늘도"}{"\n"}영어 한잔 어때요?</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="알림" style={styles.iconButton} onPress={() => router.push("/notifications")}>
                <MaterialCommunityIcons name="bell-outline" size={25} color={colors.ink} />
              </Pressable>
            </View>
            <View style={styles.memberCard}>
              <Text style={styles.memberLabel}>{user?.hasActiveSubscription ? "ACTIVE MEMBER" : "1 CUP MEMBER"}</Text>
              <Text style={styles.memberText}>{user?.hasActiveSubscription ? "전체 기사와 토론 기능을 이용할 수 있어요." : "웹에서 사용하던 계정의 콘텐츠와 기록이 그대로 연결됩니다."}</Text>
            </View>
            <Text style={styles.sectionTitle}>Latest cups</Text>
          </View>
        }
        renderItem={({ item }) => <ArticleCard article={item} onPress={() => router.push({ pathname: "/article/[articleId]", params: { articleId: item.id } })} />}
        ListEmptyComponent={query.isLoading ? <StateView kind="loading" /> : query.isError ? <StateView kind="error" message="기사 목록을 불러오지 못했습니다." onRetry={() => void query.refetch()} /> : <StateView kind="empty" title="공개된 기사가 아직 없어요" />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  list: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  header: { paddingTop: spacing.lg },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5 },
  title: { color: colors.ink, fontSize: 31, lineHeight: 38, fontWeight: "900", marginTop: spacing.sm, letterSpacing: -1 },
  iconButton: { width: 46, height: 46, borderRadius: 17, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  memberCard: { backgroundColor: colors.ink, borderRadius: 20, padding: spacing.lg, marginTop: spacing.xl },
  memberLabel: { color: "#ffb59f", fontSize: type.caption, fontWeight: "900", letterSpacing: 1.3 },
  memberText: { color: colors.white, fontSize: type.detail, lineHeight: 21, marginTop: spacing.sm },
  sectionTitle: { color: colors.ink, fontSize: type.heading, fontWeight: "900", marginTop: spacing.xxl, marginBottom: spacing.lg }
});

