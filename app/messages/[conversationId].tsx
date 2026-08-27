import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StateView } from "@/components/StateView";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { getMessages, sendMessage } from "@/services/chat";
import { colors, radius, spacing, type } from "@/theme/tokens";

export default function ConversationScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const { user } = useAuth();
  const client = useQueryClient();
  const [body, setBody] = useState("");
  const key = ["messages", conversationId];
  const query = useQuery({ queryKey: key, queryFn: () => getMessages(conversationId), enabled: Boolean(conversationId) });
  const send = useMutation({ mutationFn: () => sendMessage(conversationId, user!.uid, body), onSuccess: () => { setBody(""); void client.invalidateQueries({ queryKey: key }); } });
  useEffect(() => {
    const channel = supabase.channel(`mobile-chat-${conversationId}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, () => void client.invalidateQueries({ queryKey: key })).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [client, conversationId]);
  return <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}><KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>{query.isLoading ? <StateView kind="loading" /> : query.isError ? <StateView kind="error" onRetry={() => void query.refetch()} /> : <FlatList data={query.data ?? []} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} renderItem={({ item }) => { const mine = item.senderId === user?.uid; return <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}><Text style={[styles.message, mine && styles.mineText]}>{item.body}</Text><Text style={[styles.time, mine && styles.mineTime]}>{new Date(item.createdAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}</Text></View>; }} ListEmptyComponent={<StateView kind="empty" title="첫 메시지를 보내보세요" />} />}<View style={styles.composer}><TextInput value={body} onChangeText={setBody} placeholder="메시지 입력" placeholderTextColor="#aaa69d" multiline maxLength={2000} style={styles.input} /><Pressable accessibilityRole="button" disabled={!body.trim() || send.isPending} onPress={() => send.mutate()} style={[styles.send, (!body.trim() || send.isPending) && styles.disabled]}><MaterialCommunityIcons name="send" size={22} color={colors.white} /></Pressable></View></KeyboardAvoidingView></SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, flex: { flex: 1 }, list: { flexGrow: 1, justifyContent: "flex-end", padding: spacing.lg, gap: spacing.sm }, bubble: { maxWidth: "80%", borderRadius: 18, paddingHorizontal: spacing.md, paddingVertical: 10 }, mine: { backgroundColor: colors.brand, alignSelf: "flex-end", borderBottomRightRadius: 5 }, theirs: { backgroundColor: colors.surface, alignSelf: "flex-start", borderBottomLeftRadius: 5, borderWidth: 1, borderColor: colors.line }, message: { color: colors.ink, fontSize: type.body, lineHeight: 22 }, mineText: { color: colors.white }, time: { color: colors.muted, fontSize: 9, marginTop: spacing.xs, alignSelf: "flex-end" }, mineTime: { color: "rgba(255,255,255,0.7)" }, composer: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm, padding: spacing.md, backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line }, input: { flex: 1, minHeight: 46, maxHeight: 110, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 18, paddingHorizontal: spacing.md, paddingVertical: spacing.md, color: colors.ink, fontSize: type.body }, send: { width: 46, height: 46, borderRadius: 17, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" }, disabled: { opacity: 0.45 }
});

