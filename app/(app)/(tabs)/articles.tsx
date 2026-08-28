import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ArticleCard } from "@/components/ArticleCard";
import { StateView } from "@/components/StateView";
import { supabase } from "@/lib/supabase";
import { getPublishedArticles } from "@/services/articles";
import { hasParticipatedInMeetup } from "@/services/meetups";
import { useAuth } from "@/providers/AuthProvider";
import { colors, spacing, type } from "@/theme/tokens";

export default function ArticlesScreen() {
  const { user } = useAuth();
  const client = useQueryClient();
  const access = useQuery({
    queryKey: ["article-access", user?.uid],
    queryFn: () => hasParticipatedInMeetup(user!.uid),
    enabled: Boolean(user)
  });
  const query = useQuery({
    queryKey: ["articles"],
    queryFn: () => getPublishedArticles(30),
    enabled: access.data === true
  });

  useEffect(() => {
    const channel = supabase.channel("mobile-published-articles").on(
      "postgres_changes",
      { event: "*", schema: "public", table: "articles" },
      () => void client.invalidateQueries({ queryKey: ["articles"] })
    ).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [client]);

  if (access.isLoading) return <StateView kind="loading" title="참여 내역을 확인하고 있어요" />;
  if (access.isError) return <StateView kind="error" message="기사 이용 권한을 확인하지 못했어요." onRetry={() => void access.refetch()} />;
  if (!access.data) return <StateView kind="empty" title="밋업 참여 후 기사를 읽을 수 있어요" message="밋업에 참여하면 영어 학습 기사가 열립니다." />;

  return <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}><FlatList
    data={query.data ?? []}
    keyExtractor={(item) => item.id}
    contentContainerStyle={styles.list}
    refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />}
    ListHeaderComponent={<View style={styles.header}><View style={styles.headerRow}><View><Text style={styles.eyebrow}>1 CUP READING</Text><Text style={styles.title}>오늘의 영어,{"\n"}가볍게 읽어볼까요?</Text></View><Pressable accessibilityRole="button" accessibilityLabel="알림" style={styles.iconButton} onPress={() => router.push("/notifications")}><MaterialCommunityIcons name="bell-outline" size={25} color={colors.ink} /></Pressable></View><Text style={styles.sectionTitle}>Latest cups</Text></View>}
    renderItem={({ item }) => <ArticleCard article={item} onPress={() => router.push({ pathname: "/article/[articleId]", params: { articleId: item.id } })} />}
    ListEmptyComponent={query.isLoading ? <StateView kind="loading" /> : query.isError ? <StateView kind="error" message="기사 목록을 불러오지 못했습니다." onRetry={() => void query.refetch()} /> : <StateView kind="empty" title="공개된 기사가 아직 없어요" />}
  /></SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, list: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }, header: { paddingTop: spacing.lg }, headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }, eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5 }, title: { color: colors.ink, fontSize: 31, lineHeight: 38, fontWeight: "900", marginTop: spacing.sm, letterSpacing: -1 }, iconButton: { width: 46, height: 46, borderRadius: 17, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" }, sectionTitle: { color: colors.ink, fontSize: type.heading, fontWeight: "900", marginTop: spacing.xxl, marginBottom: spacing.lg }
});
