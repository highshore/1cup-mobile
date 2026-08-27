import type { ArticleDetail, ArticleSummary, DiscussionTopic } from "@/types/domain";

export type ArticleRow = Record<string, unknown> & { id: string };

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function discussionEntries(row: ArticleRow): Array<{ id: string; text: string }> {
  const topics = strings(row.discussion_topics);
  const ids = strings(row.discussion_topic_ids);
  return topics.flatMap((topic, index) => {
    const trimmed = topic.trim();
    if (!trimmed) return [];
    const configuredId = ids[index];
    return [{
      id: configuredId && /^[A-Za-z0-9_-]+$/.test(configuredId)
        ? configuredId
        : `topic-${index}`,
      text: trimmed
    }];
  });
}

export function articleSummaryFromRow(row: ArticleRow): ArticleSummary {
  const title = record(row.title);
  const content = record(row.content);
  const english = strings(content.english);
  const keywords = strings(row.keywords).length
    ? strings(row.keywords)
    : strings(row.pronunciation_keywords);

  return {
    id: row.id,
    titleEnglish: text(title.english),
    titleKorean: text(title.korean),
    excerpt: english[0]?.slice(0, 180) ?? "",
    imageUrl: text(row.image_url) || null,
    publishedAt: text(row.timestamp) || text(row.created_at) || null,
    keywords: keywords.slice(0, 6)
  };
}

export function articleDetailFromRow(
  row: ArticleRow,
  stats: Record<string, { upvotes: number; downvotes: number; score: number }> = {},
  votes: Record<string, -1 | 1> = {}
): ArticleDetail {
  const summary = articleSummaryFromRow(row);
  const content = record(row.content);
  const audio = record(row.audio);
  const topics: DiscussionTopic[] = discussionEntries(row).map((topic) => ({
    ...topic,
    upvotes: stats[topic.id]?.upvotes ?? 0,
    downvotes: stats[topic.id]?.downvotes ?? 0,
    score: stats[topic.id]?.score ?? 0,
    myVote: votes[topic.id] ?? 0
  }));

  return {
    ...summary,
    englishParagraphs: strings(content.english),
    koreanParagraphs: strings(content.korean),
    discussionTopics: topics,
    pronunciationKeywords: summary.keywords,
    sourceUrl: text(row.source_url) || text(row.url) || null,
    audioUrl: text(audio.url) || null
  };
}

