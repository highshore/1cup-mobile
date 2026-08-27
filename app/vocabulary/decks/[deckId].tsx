import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { StateView } from "@/components/StateView";
import { useAuth } from "@/providers/AuthProvider";
import { getVocabularyDeck } from "@/services/vocabulary";
import { colors, radius, spacing, type } from "@/theme/tokens";

export default function DeckScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const { user } = useAuth();
  const query = useQuery({ queryKey: ["vocabulary-deck", deckId, user?.uid], queryFn: () => getVocabularyDeck(deckId, user!.uid), enabled: Boolean(deckId && user) });
  if (query.isLoading) return <StateView kind="loading" />;
  if (query.isError || !query.data) return <StateView kind="error" onRetry={() => void query.refetch()} />;
  return <FlatList style={styles.page} data={query.data.items} keyExtractor={(item) => item.id} refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />} contentContainerStyle={styles.list} ListHeaderComponent={<View style={styles.header}><View style={styles.cover}><Text style={styles.emoji}>{query.data.deck.icon}</Text></View><View style={styles.headerBody}><Text style={styles.title}>{query.data.deck.name}</Text><Text style={styles.description}>{query.data.deck.description || "나만의 단어를 모아보세요."}</Text><Text style={styles.count}>{query.data.deck.itemCount} words</Text></View></View>} renderItem={({ item }) => <View style={styles.wordCard}><View style={styles.wordTop}><Text style={styles.word}>{item.term}</Text>{item.grammarType ? <Text style={styles.grammar}>{item.grammarType}</Text> : null}</View>{item.definitionEnglish ? <Text style={styles.definition}>{item.definitionEnglish}</Text> : null}{item.definitionKorean ? <Text style={styles.korean}>{item.definitionKorean}</Text> : null}</View>} ListEmptyComponent={<View style={styles.empty}><MaterialCommunityIcons name="book-plus-outline" size={40} color={colors.muted} /><Text style={styles.emptyTitle}>저장한 단어가 없어요</Text><Text style={styles.emptyText}>기사의 단어 칩을 눌러 뜻을 보고 저장해보세요.</Text></View>} />;
}

const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: colors.canvas }, list: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxl }, header: { flexDirection: "row", alignItems: "center", gap: spacing.lg, paddingVertical: spacing.lg, marginBottom: spacing.lg }, cover: { width: 72, height: 72, borderRadius: 22, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }, emoji: { fontSize: 34 }, headerBody: { flex: 1 }, title: { color: colors.ink, fontSize: type.title, fontWeight: "900" }, description: { color: colors.muted, fontSize: type.detail, marginTop: spacing.xs }, count: { color: colors.brand, fontSize: type.caption, fontWeight: "900", marginTop: spacing.sm }, wordCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md }, wordTop: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm }, word: { color: colors.ink, fontSize: type.heading, fontWeight: "900" }, grammar: { color: colors.brand, fontSize: type.caption, fontWeight: "800", textTransform: "uppercase" }, definition: { color: colors.ink, fontSize: type.detail, lineHeight: 21, marginTop: spacing.sm }, korean: { color: colors.muted, fontSize: type.detail, lineHeight: 21, marginTop: spacing.xs }, empty: { alignItems: "center", paddingVertical: 70 }, emptyTitle: { color: colors.ink, fontSize: type.heading, fontWeight: "900", marginTop: spacing.md }, emptyText: { color: colors.muted, fontSize: type.detail, textAlign: "center", marginTop: spacing.sm } });
