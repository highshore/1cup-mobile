import { supabase } from "@/lib/supabase";
import type { ChatMessage, ConversationSummary } from "@/types/domain";

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

export async function getConversations(): Promise<ConversationSummary[]> {
  await supabase.rpc("get_or_create_system_conversation");
  const { data, error } = await supabase.rpc("chat_conversation_summaries");
  if (error) throw error;
  return (Array.isArray(data) ? data : []).flatMap((raw) => {
    const row = record(raw);
    if (!row || typeof row.conversation_id !== "string") return [];
    return [{
      conversationId: row.conversation_id,
      type: row.conversation_type === "system" ? "system" as const : "dm" as const,
      displayName: typeof row.other_display_name === "string" ? row.other_display_name : row.conversation_type === "system" ? "1 Cup 알림" : "멤버",
      photoUrl: typeof row.other_photo_url === "string" ? row.other_photo_url.replace(/^http:\/\//, "https://") : null,
      lastMessage: typeof row.latest_body === "string" ? row.latest_body : null,
      lastMessageAt: typeof row.latest_created_at === "string" ? row.latest_created_at : null,
      unreadCount: 0
    }];
  });
}

export async function getMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("id,conversation_id,sender_id,type,body,created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).reverse().map((row) => ({
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    type: row.type,
    body: row.body,
    createdAt: row.created_at
  }));
}

export async function sendMessage(conversationId: string, senderId: string, body: string) {
  const { error } = await supabase.from("messages").insert({ conversation_id: conversationId, sender_id: senderId, type: "text", body: body.trim() });
  if (error) throw error;
}

export async function getOrCreateDm(otherUserId: string) {
  const { data, error } = await supabase.rpc("get_or_create_dm", { p_other_user_id: otherUserId });
  if (error) throw error;
  if (typeof data !== "string") throw new Error("Conversation unavailable");
  return data;
}

export async function getUnreadNotificationCount() {
  const { data, error } = await supabase.rpc("notification_unread_count");
  if (error) throw error;
  return typeof data === "number" ? Math.max(0, data) : 0;
}

export interface NotificationItem {
  id: string;
  body: string;
  title: string | null;
  actionLabel: string | null;
  actionUrl: string | null;
  createdAt: string;
  readAt: string | null;
}

export async function getNotifications(): Promise<NotificationItem[]> {
  const { data: conversationId, error: roomError } = await supabase.rpc("get_or_create_system_conversation");
  if (roomError) throw roomError;
  if (typeof conversationId !== "string") throw new Error("Notification room unavailable");
  const { data: messages, error } = await supabase.from("messages").select("id,body,metadata,created_at").eq("conversation_id", conversationId).in("type", ["system", "meetup"]).order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  const ids = (messages ?? []).map((item) => item.id);
  const { data: reads, error: readsError } = ids.length
    ? await supabase.from("notification_reads").select("message_id,read_at").in("message_id", ids)
    : { data: [], error: null };
  if (readsError) throw readsError;
  const readMap = new Map((reads ?? []).map((item) => [item.message_id, item.read_at]));
  return (messages ?? []).map((item) => {
    const metadata = item.metadata !== null && typeof item.metadata === "object" && !Array.isArray(item.metadata) ? item.metadata as Record<string, unknown> : {};
    return {
      id: item.id,
      body: item.body,
      title: typeof metadata.title === "string" ? metadata.title : null,
      actionLabel: typeof metadata.actionLabel === "string" ? metadata.actionLabel : null,
      actionUrl: typeof metadata.actionUrl === "string" && metadata.actionUrl.startsWith("/") ? metadata.actionUrl : null,
      createdAt: item.created_at,
      readAt: readMap.get(item.id) ?? null
    };
  });
}

export async function markNotificationRead(messageId: string) {
  const { error } = await supabase.from("notification_reads").insert({ message_id: messageId });
  if (error && error.code !== "23505") throw error;
}
