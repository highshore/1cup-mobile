export interface AppUser {
  uid: string;
  authId: string;
  email: string | null;
  displayName: string | null;
  phoneNumber: string | null;
  photoUrl: string | null;
  hasActiveSubscription: boolean;
  accountStatus: string;
  isGdgMember: boolean;
  onboardingCompletedAt: string | null;
}

export interface ArticleSummary {
  id: string;
  titleEnglish: string;
  titleKorean: string;
  excerpt: string;
  imageUrl: string | null;
  publishedAt: string | null;
  keywords: string[];
}

export interface DiscussionTopic {
  id: string;
  text: string;
  upvotes: number;
  downvotes: number;
  score: number;
  myVote: -1 | 0 | 1;
}

export interface ArticleDetail extends ArticleSummary {
  englishParagraphs: string[];
  koreanParagraphs: string[];
  discussionTopics: DiscussionTopic[];
  pronunciationKeywords: string[];
  sourceUrl: string | null;
  audioUrl: string | null;
}

export interface VocabularyMeaning {
  id: string;
  entryId: string;
  term: string;
  grammarType: string | null;
  definitionEnglish: string | null;
  definitionKorean: string | null;
  pronunciationIpa: string | null;
  exampleEnglish: string | null;
  exampleKorean: string | null;
  audioUrl: string | null;
  imageUrl: string | null;
}

export interface VocabularyDeck {
  id: string;
  ownerUserId: string;
  name: string;
  description: string;
  visibility: "private" | "public";
  isOfficial: boolean;
  isPersonal: boolean;
  icon: string;
  coverImageUrl: string | null;
  itemCount: number;
  followerCount: number;
  isFollowed: boolean;
}

export interface MeetupSummary {
  id: string;
  title: string;
  description: string;
  dateTime: string | null;
  durationMinutes: number | null;
  maxParticipants: number | null;
  currentParticipants: number;
  imageUrl: string | null;
  locationName: string | null;
  locationAddress: string | null;
  attendees: MeetupAttendee[];
}

export interface MeetupAttendee {
  uid: string;
  displayName: string;
  photoUrl: string | null;
  isLeader: boolean;
}

export interface ConversationSummary {
  conversationId: string;
  type: "dm" | "system";
  displayName: string;
  photoUrl: string | null;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string | null;
  type: string;
  body: string;
  createdAt: string;
}
