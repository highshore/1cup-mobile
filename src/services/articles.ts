import { articleDetailFromRow, articleSummaryFromRow, type ArticleRow } from "@/domain/articles";
import { supabase } from "@/lib/supabase";
import type { ArticleDetail, ArticleSummary, VocabularyMeaning } from "@/types/domain";

export async function getPublishedArticles(limit = 30): Promise<ArticleSummary[]> {
  const { data, error } = await supabase
    .from("articles")
    .select("id,title,content,image_url,timestamp,created_at,keywords,pronunciation_keywords")
    .eq("publication_status", "published")
    .order("timestamp", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((row) => articleSummaryFromRow(row as ArticleRow));
}

export async function getArticle(articleId: string, userId?: string): Promise<ArticleDetail> {
  const { data: row, error } = await supabase
    .from("articles")
    .select("*")
    .eq("id", articleId)
    .maybeSingle();
  if (error) throw error;
  if (!row) throw new Error("Article not found");
  const articleRow = row as ArticleRow;
  const topicIds = articleDetailFromRow(articleRow).discussionTopics.map((topic) => topic.id);

  const statsQuery = supabase
    .from("article_discussion_stats")
    .select("topic_id,upvotes,downvotes,score")
    .eq("article_id", articleId);
  const votesQuery = userId && topicIds.length
    ? supabase
      .from("article_discussion_votes")
      .select("topic_id,vote")
      .eq("article_id", articleId)
      .in("topic_id", topicIds)
    : Promise.resolve({ data: [], error: null });

  const [{ data: statsRows, error: statsError }, { data: voteRows, error: votesError }] =
    await Promise.all([statsQuery, votesQuery]);
  if (statsError) throw statsError;
  // Votes may be intentionally unreadable for a non-subscriber. Rendering stats is
  // still useful and the server will enforce voting entitlement.
  if (votesError && userId) console.warn("Unable to load own discussion votes", votesError.message);

  const stats: Record<string, { upvotes: number; downvotes: number; score: number }> = {};
  for (const item of statsRows ?? []) {
    if (typeof item.topic_id !== "string") continue;
    stats[item.topic_id] = {
      upvotes: typeof item.upvotes === "number" ? item.upvotes : 0,
      downvotes: typeof item.downvotes === "number" ? item.downvotes : 0,
      score: typeof item.score === "number" ? item.score : 0
    };
  }
  const votes: Record<string, -1 | 1> = {};
  for (const item of voteRows ?? []) {
    if (typeof item.topic_id === "string" && (item.vote === -1 || item.vote === 1)) {
      votes[item.topic_id] = item.vote;
    }
  }
  return articleDetailFromRow(articleRow, stats, votes);
}

export async function findVocabularyMeaning(term: string): Promise<VocabularyMeaning | null> {
  const normalized = term.trim().toLowerCase();
  if (!normalized) return null;
  const { data, error } = await supabase
    .from("dictionary_entries")
    .select("id,term,dictionary_meanings(id,entry_id,grammar_type,definition_en,definition_ko,pronunciation_ipa,example_en,example_ko,audio_url,image_url,meaning_order)")
    .eq("language_code", "en")
    .eq("normalized_term", normalized)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const meanings = Array.isArray(data.dictionary_meanings)
    ? [...data.dictionary_meanings].sort((a, b) => (a.meaning_order ?? 0) - (b.meaning_order ?? 0))
    : [];
  const meaning = meanings[0];
  if (!meaning) return null;
  return {
    id: meaning.id,
    entryId: data.id,
    term: data.term,
    grammarType: meaning.grammar_type,
    definitionEnglish: meaning.definition_en,
    definitionKorean: meaning.definition_ko,
    pronunciationIpa: meaning.pronunciation_ipa,
    exampleEnglish: meaning.example_en,
    exampleKorean: meaning.example_ko,
    audioUrl: meaning.audio_url,
    imageUrl: meaning.image_url
  };
}

export async function saveVocabularyTerm(term: string, articleId: string, meaningId: string | null) {
  const { error } = await supabase.rpc("save_vocabulary_term", {
    p_term: term,
    p_source_article_id: articleId,
    p_meaning_id: meaningId
  });
  if (error) throw error;
}

export interface DiscussionVoteResult {
  topicId: string;
  vote: -1 | 0 | 1;
  upvotes: number;
  downvotes: number;
  score: number;
}

export async function voteOnDiscussion(articleId: string, topicId: string, vote: -1 | 0 | 1) {
  const { data, error } = await supabase.functions.invoke<DiscussionVoteResult>("discussion-vote", {
    body: { articleId, topicId, vote }
  });
  if (error) throw error;
  if (!data) throw new Error("Voting did not return a result");
  return data;
}

