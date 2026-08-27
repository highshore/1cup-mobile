import { supabase } from "@/lib/supabase";
import type { VocabularyDeck } from "@/types/domain";

interface DeckRow {
  id: string;
  owner_user_id: string | null;
  name: string;
  description: string;
  visibility: string;
  is_official: boolean;
  system_key: string | null;
  icon: string;
  cover_image_url: string | null;
  item_count: number;
  follower_count: number;
}

function mapDeck(row: DeckRow, followed: Set<string>): VocabularyDeck {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id ?? "",
    name: row.name,
    description: row.description,
    visibility: row.visibility === "public" ? "public" : "private",
    isOfficial: row.is_official,
    isPersonal: row.system_key?.startsWith("personal:") === true,
    icon: row.icon || "📚",
    coverImageUrl: row.cover_image_url,
    itemCount: row.item_count,
    followerCount: row.follower_count,
    isFollowed: followed.has(row.id)
  };
}

export async function getVocabularyDecks(userId: string): Promise<VocabularyDeck[]> {
  const { error: ensureError } = await supabase.rpc("ensure_personal_vocabulary_deck");
  if (ensureError) throw ensureError;
  const [{ data: own, error: ownError }, { data: publicDecks, error: publicError }, { data: follows, error: followsError }] = await Promise.all([
    supabase.from("vocabulary_decks").select("*").eq("owner_user_id", userId).order("updated_at", { ascending: false }),
    supabase.from("vocabulary_decks").select("*").eq("visibility", "public").order("follower_count", { ascending: false }).limit(100),
    supabase.from("vocabulary_deck_follows").select("deck_id").eq("user_id", userId)
  ]);
  if (ownError) throw ownError;
  if (publicError) throw publicError;
  if (followsError) throw followsError;
  const followed = new Set((follows ?? []).map((item) => item.deck_id));
  const unique = new Map<string, DeckRow>();
  for (const row of [...(own ?? []), ...(publicDecks ?? [])]) unique.set(row.id, row as DeckRow);
  return [...unique.values()].map((row) => mapDeck(row, followed));
}

export async function createVocabularyDeck(userId: string, name: string) {
  const { data, error } = await supabase
    .from("vocabulary_decks")
    .insert({ owner_user_id: userId, name: name.trim(), description: "", visibility: "private", is_official: false })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function toggleDeckFollow(deck: VocabularyDeck, userId: string) {
  if (deck.isFollowed) {
    const { error } = await supabase.from("vocabulary_deck_follows").delete().eq("deck_id", deck.id).eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("vocabulary_deck_follows").insert({ deck_id: deck.id, user_id: userId });
    if (error) throw error;
  }
}

export interface DeckDetail {
  deck: VocabularyDeck;
  items: Array<{ id: string; term: string; grammarType: string | null; definitionEnglish: string | null; definitionKorean: string | null }>;
}

export async function getVocabularyDeck(deckId: string, userId: string): Promise<DeckDetail> {
  const [{ data: deckRow, error: deckError }, { data: itemRows, error: itemError }, { data: follow }] = await Promise.all([
    supabase.from("vocabulary_decks").select("*").eq("id", deckId).maybeSingle(),
    supabase.from("vocabulary_deck_items").select("id,entry:dictionary_entries!vocabulary_deck_items_entry_id_fkey(term),meaning:dictionary_meanings!vocabulary_deck_items_meaning_id_fkey(grammar_type,definition_en,definition_ko)").eq("deck_id", deckId).order("position", { ascending: true, nullsFirst: false }),
    supabase.from("vocabulary_deck_follows").select("deck_id").eq("deck_id", deckId).eq("user_id", userId).maybeSingle()
  ]);
  if (deckError) throw deckError;
  if (itemError) throw itemError;
  if (!deckRow) throw new Error("Deck not found");
  const followed = new Set(follow ? [deckId] : []);
  return {
    deck: mapDeck(deckRow as DeckRow, followed),
    items: (itemRows ?? []).map((row) => {
      const entry = (Array.isArray(row.entry) ? row.entry[0] : row.entry) as { term?: string } | null;
      const meaning = (Array.isArray(row.meaning) ? row.meaning[0] : row.meaning) as { grammar_type?: string | null; definition_en?: string | null; definition_ko?: string | null } | null;
      return { id: row.id, term: entry?.term ?? "", grammarType: meaning?.grammar_type ?? null, definitionEnglish: meaning?.definition_en ?? null, definitionKorean: meaning?.definition_ko ?? null };
    })
  };
}
