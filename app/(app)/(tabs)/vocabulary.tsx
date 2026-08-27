import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Modal, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { StateView } from "@/components/StateView";
import { messageFromError } from "@/lib/errors";
import { useAuth } from "@/providers/AuthProvider";
import { createVocabularyDeck, getVocabularyDecks, toggleDeckFollow } from "@/services/vocabulary";
import { colors, radius, spacing, type } from "@/theme/tokens";

export default function VocabularyScreen() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const query = useQuery({ queryKey: ["vocabulary-decks", user?.uid], queryFn: () => getVocabularyDecks(user!.uid), enabled: Boolean(user) });
  const create = useMutation({
    mutationFn: () => createVocabularyDeck(user!.uid, name),
    onSuccess: (id) => { setCreateOpen(false); setName(""); void client.invalidateQueries({ queryKey: ["vocabulary-decks"] }); router.push({ pathname: "/vocabulary/decks/[deckId]", params: { deckId: id } }); },
    onError: (cause) => setError(messageFromError(cause))
  });
  const follow = useMutation({
    mutationFn: (deck: NonNullable<typeof query.data>[number]) => toggleDeckFollow(deck, user!.uid),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["vocabulary-decks"] }),
    onError: (cause) => setError(messageFromError(cause))
  });

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />}
        ListHeaderComponent={<View style={styles.header}><View><Text style={styles.eyebrow}>MY LEARNING</Text><Text style={styles.title}>내 단어장</Text></View><Pressable accessibilityRole="button" accessibilityLabel="새 단어장" style={styles.add} onPress={() => setCreateOpen(true)}><MaterialCommunityIcons name="plus" size={25} color={colors.white} /></Pressable></View>}
        renderItem={({ item }) => (
          <Pressable style={({ pressed }) => [styles.deck, pressed && styles.pressed]} onPress={() => router.push({ pathname: "/vocabulary/decks/[deckId]", params: { deckId: item.id } })}>
            <View style={styles.icon}>{item.coverImageUrl ? <MaterialCommunityIcons name="image-outline" size={26} color={colors.brand} /> : <Text style={styles.emoji}>{item.icon}</Text>}</View>
            <View style={styles.deckBody}><View style={styles.nameRow}><Text style={styles.deckName}>{item.name}</Text>{item.isOfficial ? <Text style={styles.badge}>OFFICIAL</Text> : null}</View><Text numberOfLines={2} style={styles.description}>{item.description || (item.isPersonal ? "기사에서 저장한 단어가 모여요." : "설명이 없습니다.")}</Text><Text style={styles.count}>{item.itemCount} words · {item.followerCount} followers</Text></View>
            {!item.isPersonal && item.ownerUserId !== user?.uid ? <Pressable hitSlop={8} onPress={(event) => { event.stopPropagation(); follow.mutate(item); }}><MaterialCommunityIcons name={item.isFollowed ? "bookmark" : "bookmark-outline"} size={25} color={colors.brand} /></Pressable> : <MaterialCommunityIcons name="chevron-right" size={24} color={colors.muted} />}
          </Pressable>
        )}
        ListEmptyComponent={query.isLoading ? <StateView kind="loading" /> : query.isError ? <StateView kind="error" onRetry={() => void query.refetch()} /> : <StateView kind="empty" />}
      />
      <Modal visible={createOpen} transparent animationType="fade" onRequestClose={() => setCreateOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setCreateOpen(false)}><Pressable style={styles.modal} onPress={(event) => event.stopPropagation()}><Text style={styles.modalTitle}>새 단어장</Text><TextInput value={name} onChangeText={setName} placeholder="단어장 이름" placeholderTextColor="#aaa69d" autoFocus maxLength={80} style={styles.input} />{error ? <Text style={styles.error}>{error}</Text> : null}<View style={styles.actions}><Button label="취소" variant="secondary" onPress={() => setCreateOpen(false)} style={styles.action} /><Button label="만들기" disabled={!name.trim()} loading={create.isPending} onPress={() => create.mutate()} style={styles.action} /></View></Pressable></Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, list: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxl }, header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: spacing.md, marginBottom: spacing.xl },
  eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5 }, title: { color: colors.ink, fontSize: type.title, fontWeight: "900", marginTop: spacing.xs }, add: { width: 48, height: 48, borderRadius: 17, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  deck: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md }, pressed: { opacity: 0.8 }, icon: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" }, emoji: { fontSize: 25 }, deckBody: { flex: 1 }, nameRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm }, deckName: { color: colors.ink, fontSize: type.body, fontWeight: "900", flexShrink: 1 }, badge: { color: colors.brand, fontSize: 9, fontWeight: "900", backgroundColor: colors.brandSoft, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5 }, description: { color: colors.muted, fontSize: type.caption, lineHeight: 18, marginTop: spacing.xs }, count: { color: colors.muted, fontSize: 11, marginTop: spacing.sm, fontWeight: "700" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: spacing.xl }, modal: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl }, modalTitle: { color: colors.ink, fontSize: type.heading, fontWeight: "900", marginBottom: spacing.lg }, input: { minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.paper, paddingHorizontal: spacing.lg, color: colors.ink, fontSize: type.body }, error: { color: colors.danger, fontSize: type.caption, marginTop: spacing.sm }, actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg }, action: { flex: 1 }
});

