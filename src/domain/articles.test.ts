import { describe, expect, it } from "vitest";

import { articleDetailFromRow, articleSummaryFromRow, discussionEntries } from "./articles";

const row = {
  id: "article-1",
  title: { english: "Markets move", korean: "시장이 움직이다" },
  content: { english: ["First paragraph", "Second paragraph"], korean: ["첫 문단", "둘째 문단"] },
  image_url: "https://example.com/article.jpg",
  pronunciation_keywords: ["market", "liquidity"],
  discussion_topics: ["What changed?", "", "What happens next?"],
  discussion_topic_ids: ["change", "ignored", "invalid id"],
  timestamp: "2026-08-27T00:00:00.000Z"
};

describe("article mappings", () => {
  it("maps migrated article JSON without leaking database shapes into UI", () => {
    expect(articleSummaryFromRow(row)).toMatchObject({
      id: "article-1",
      titleEnglish: "Markets move",
      titleKorean: "시장이 움직이다",
      excerpt: "First paragraph",
      keywords: ["market", "liquidity"]
    });
  });

  it("preserves valid topic ids and creates stable ids for invalid or legacy ids", () => {
    expect(discussionEntries(row)).toEqual([
      { id: "change", text: "What changed?" },
      { id: "topic-2", text: "What happens next?" }
    ]);
  });

  it("joins aggregate stats and the current member vote", () => {
    const detail = articleDetailFromRow(
      row,
      { change: { upvotes: 4, downvotes: 1, score: 3 } },
      { change: 1 }
    );
    expect(detail.discussionTopics[0]).toMatchObject({ upvotes: 4, downvotes: 1, score: 3, myVote: 1 });
    expect(detail.englishParagraphs).toHaveLength(2);
  });

  it("handles nullable JSON fields", () => {
    expect(articleDetailFromRow({ id: "empty", title: null, content: null })).toMatchObject({
      id: "empty",
      titleEnglish: "",
      englishParagraphs: [],
      discussionTopics: []
    });
  });
});

