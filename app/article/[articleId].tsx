import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Image, Linking, Modal, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { StateView } from "@/components/StateView";
import { messageFromError } from "@/lib/errors";
import { normalizeWord } from "@/lib/format";
import { useAuth } from "@/providers/AuthProvider";
import { findVocabularyMeaning, getArticle, saveVocabularyTerm, voteOnDiscussion } from "@/services/articles";
import { hasParticipatedInMeetup } from "@/services/meetups";
import { colors, radius, spacing, type } from "@/theme/tokens";
import type { VocabularyMeaning } from "@/types/domain";

export default function ArticleScreen() {
  const { articleId } = useLocalSearchParams<{ articleId: string }>();
  const { user } = useAuth();
  const client = useQueryClient();
  const [translations, setTranslations] = useState<Set<number>>(new Set());
  const [meaning, setMeaning] = useState<VocabularyMeaning | null>(null);
  const [wordLoading, setWordLoading] = useState(false);
  const [wordError, setWordError] = useState<string | null>(null);
  const queryKey = ["article", articleId, user?.uid];
  const access = useQuery({
    queryKey: ["article-access", user?.uid],
    queryFn: () => hasParticipatedInMeetup(user!.uid),
    enabled: Boolean(user)
  });
  const query = useQuery({ queryKey, queryFn: () => getArticle(articleId, user?.uid), enabled: Boolean(articleId && access.data) });
  const save = useMutation({
    mutationFn: (item: VocabularyMeaning) => saveVocabularyTerm(item.term, articleId, item.id),
    onSuccess: () => { setWordError(null); void client.invalidateQueries({ queryKey: ["vocabulary-decks"] }); },
    onError: (cause) => setWordError(messageFromError(cause))
  });
  const vote = useMutation({
    mutationFn: ({ topicId, value }: { topicId: string; value: -1 | 0 | 1 }) => voteOnDiscussion(articleId, topicId, value),
    onSuccess: () => void client.invalidateQueries({ queryKey }),
    onError: (cause) => setWordError(messageFromError(cause, "투표를 저장하지 못했습니다."))
  });

  const openWord = async (raw: string) => {
    if (!user) { router.push("/(auth)/login"); return; }
    const word = normalizeWord(raw);
    if (!word) return;
    setWordLoading(true); setWordError(null); setMeaning(null);
    try {
      const result = await findVocabularyMeaning(word);
      if (!result) setWordError(`“${word}”의 사전 뜻을 찾지 못했어요.`);
      else setMeaning(result);
    } catch (cause) { setWordError(messageFromError(cause)); }
    finally { setWordLoading(false); }
  };

  if (access.isLoading) return <StateView kind="loading" title="참여 내역을 확인하고 있어요" />;
  if (access.isError) return <StateView kind="error" message="기사 이용 권한을 확인하지 못했어요." onRetry={() => void access.refetch()} />;
  if (!access.data) return <Screen padded><StateView kind="empty" title="밋업 참여 후 기사를 읽을 수 있어요" message="밋업에 참여하면 영어 학습 기사가 열립니다." /><Button label="밋업 둘러보기" onPress={() => router.replace("/(app)/(tabs)/meetups")} /></Screen>;
  if (query.isLoading) return <StateView kind="loading" title="기사를 준비하고 있어요" />;
  if (query.isError || !query.data) return <StateView kind="error" message={messageFromError(query.error, "기사를 불러오지 못했습니다.")} onRetry={() => void query.refetch()} />;
  const article = query.data;
  const paragraphs = user ? article.englishParagraphs : article.englishParagraphs.slice(0, 2);

  return (
    <>
      <Screen scroll refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.brand} />} style={styles.screen}>
        <Text style={styles.eyebrow}>1 CUP ARTICLE</Text>
        <Text style={styles.title}>{article.titleEnglish || article.titleKorean}</Text>
        {article.titleKorean ? <Text style={styles.koreanTitle}>{article.titleKorean}</Text> : null}
        {article.imageUrl ? <Image source={{ uri: article.imageUrl }} style={styles.hero} resizeMode="cover" /> : null}

        {article.pronunciationKeywords.length ? <View style={styles.keywordSection}><Text style={styles.sectionLabel}>VOCABULARY</Text><View style={styles.chips}>{article.pronunciationKeywords.map((keyword) => <Pressable key={keyword} onPress={() => void openWord(keyword)} style={({ pressed }) => [styles.chip, pressed && styles.pressed]}><Text style={styles.chipText}>{keyword}</Text><MaterialCommunityIcons name="plus" size={16} color={colors.brand} /></Pressable>)}</View></View> : null}

        <View style={styles.articleBody}>
          {paragraphs.map((paragraph, index) => (
            <View key={`${index}-${paragraph.slice(0, 12)}`} style={styles.paragraphBlock}>
              <Text style={styles.paragraph}>{paragraph}</Text>
              {article.koreanParagraphs[index] ? <Pressable accessibilityRole="button" onPress={() => setTranslations((current) => { const next = new Set(current); if (next.has(index)) next.delete(index); else next.add(index); return next; })} style={styles.translationButton}><MaterialCommunityIcons name="translate" size={17} color={colors.brand} /><Text style={styles.translationButtonText}>{translations.has(index) ? "번역 숨기기" : "번역 보기"}</Text></Pressable> : null}
              {translations.has(index) ? <Text style={styles.translation}>{article.koreanParagraphs[index]}</Text> : null}
            </View>
          ))}
        </View>

        {!user && article.englishParagraphs.length > paragraphs.length ? <View style={styles.paywall}><MaterialCommunityIcons name="lock-outline" size={25} color={colors.brand} /><View style={styles.paywallBody}><Text style={styles.paywallTitle}>계속 읽으려면 로그인해주세요</Text><Text style={styles.paywallText}>기존 1 Cup 계정으로 전체 기사와 단어 저장을 이용할 수 있어요.</Text><Button label="로그인" onPress={() => router.push("/(auth)/login")} style={styles.paywallButton} /></View></View> : null}

        {article.discussionTopics.length ? <View style={styles.discussion}><Text style={styles.sectionLabel}>DISCUSSION</Text><Text style={styles.discussionTitle}>한 잔 더 깊게 생각해보기</Text>{article.discussionTopics.map((topic) => <View key={topic.id} style={styles.topic}><Text style={styles.topicText}>{topic.text}</Text><View style={styles.voteRow}><Pressable disabled={!user?.hasActiveSubscription || vote.isPending} onPress={() => vote.mutate({ topicId: topic.id, value: topic.myVote === 1 ? 0 : 1 })} style={[styles.voteButton, topic.myVote === 1 && styles.voteActive, !user?.hasActiveSubscription && styles.disabled]}><MaterialCommunityIcons name="arrow-up" size={18} color={topic.myVote === 1 ? colors.white : colors.ink} /><Text style={[styles.voteText, topic.myVote === 1 && styles.voteTextActive]}>{topic.upvotes}</Text></Pressable><Pressable disabled={!user?.hasActiveSubscription || vote.isPending} onPress={() => vote.mutate({ topicId: topic.id, value: topic.myVote === -1 ? 0 : -1 })} style={[styles.voteButton, topic.myVote === -1 && styles.voteDownActive, !user?.hasActiveSubscription && styles.disabled]}><MaterialCommunityIcons name="arrow-down" size={18} color={topic.myVote === -1 ? colors.white : colors.ink} /><Text style={[styles.voteText, topic.myVote === -1 && styles.voteTextActive]}>{topic.downvotes}</Text></Pressable><Text style={styles.score}>score {topic.score}</Text></View></View>)}{!user?.hasActiveSubscription ? <Text style={styles.memberOnly}>토론 투표는 참여 중인 멤버에게 제공됩니다.</Text> : null}</View> : null}

        {article.sourceUrl ? <Button label="원문 열기" variant="secondary" onPress={() => void Linking.openURL(article.sourceUrl!)} style={styles.source} /> : null}
      </Screen>

      <Modal visible={wordLoading || Boolean(meaning) || Boolean(wordError)} transparent animationType="slide" onRequestClose={() => { setMeaning(null); setWordError(null); }}>
        <Pressable style={styles.backdrop} onPress={() => { if (!wordLoading) { setMeaning(null); setWordError(null); } }}><Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
          {wordLoading ? <StateView kind="loading" title="뜻을 찾고 있어요" /> : meaning ? <><View style={styles.wordHeader}><View><Text style={styles.word}>{meaning.term}</Text>{meaning.pronunciationIpa ? <Text style={styles.ipa}>{meaning.pronunciationIpa}</Text> : null}</View><Pressable onPress={() => setMeaning(null)} hitSlop={10}><MaterialCommunityIcons name="close" size={24} color={colors.ink} /></Pressable></View>{meaning.grammarType ? <Text style={styles.grammar}>{meaning.grammarType}</Text> : null}<Text style={styles.definition}>{meaning.definitionEnglish || "No English definition"}</Text>{meaning.definitionKorean ? <Text style={styles.definitionKo}>{meaning.definitionKorean}</Text> : null}{meaning.exampleEnglish ? <View style={styles.example}><Text style={styles.exampleEn}>{meaning.exampleEnglish}</Text>{meaning.exampleKorean ? <Text style={styles.exampleKo}>{meaning.exampleKorean}</Text> : null}</View> : null}{wordError ? <Text style={styles.modalError}>{wordError}</Text> : null}<Button label={save.isSuccess ? "저장했어요" : "내 단어장에 저장"} loading={save.isPending} disabled={save.isSuccess} onPress={() => save.mutate(meaning)} style={styles.saveButton} /></> : <><Text style={styles.modalError}>{wordError}</Text><Button label="닫기" variant="secondary" onPress={() => setWordError(null)} /></>}
        </Pressable></Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: 70 }, eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5, marginTop: spacing.lg }, title: { color: colors.ink, fontSize: 31, lineHeight: 38, fontWeight: "900", marginTop: spacing.md, letterSpacing: -0.8 }, koreanTitle: { color: colors.muted, fontSize: type.body, lineHeight: 24, marginTop: spacing.sm }, hero: { width: "100%", height: 220, borderRadius: radius.lg, marginTop: spacing.xl, backgroundColor: colors.line },
  keywordSection: { marginTop: spacing.xl }, sectionLabel: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.4 }, chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md }, chip: { flexDirection: "row", alignItems: "center", gap: spacing.xs, backgroundColor: colors.brandSoft, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 9 }, chipText: { color: colors.ink, fontSize: type.detail, fontWeight: "700" }, pressed: { opacity: 0.7 },
  articleBody: { marginTop: spacing.xxl }, paragraphBlock: { marginBottom: spacing.xl }, paragraph: { color: colors.ink, fontSize: 18, lineHeight: 30, letterSpacing: -0.1 }, translationButton: { flexDirection: "row", alignItems: "center", gap: spacing.xs, alignSelf: "flex-start", marginTop: spacing.sm, paddingVertical: spacing.xs }, translationButtonText: { color: colors.brand, fontSize: type.caption, fontWeight: "800" }, translation: { color: colors.muted, fontSize: type.body, lineHeight: 25, backgroundColor: colors.paper, borderLeftWidth: 3, borderLeftColor: colors.brand, padding: spacing.md, marginTop: spacing.sm },
  paywall: { flexDirection: "row", gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.lg }, paywallBody: { flex: 1 }, paywallTitle: { color: colors.ink, fontSize: type.body, fontWeight: "900" }, paywallText: { color: colors.muted, fontSize: type.detail, lineHeight: 21, marginTop: spacing.xs }, paywallButton: { marginTop: spacing.md },
  discussion: { marginTop: spacing.xxxl }, discussionTitle: { color: colors.ink, fontSize: type.heading, fontWeight: "900", marginTop: spacing.xs, marginBottom: spacing.lg }, topic: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md }, topicText: { color: colors.ink, fontSize: type.body, lineHeight: 24, fontWeight: "700" }, voteRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md }, voteButton: { flexDirection: "row", alignItems: "center", gap: spacing.xs, borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }, voteActive: { backgroundColor: colors.success, borderColor: colors.success }, voteDownActive: { backgroundColor: colors.danger, borderColor: colors.danger }, voteText: { color: colors.ink, fontSize: type.caption, fontWeight: "900" }, voteTextActive: { color: colors.white }, score: { color: colors.muted, fontSize: type.caption, marginLeft: "auto" }, disabled: { opacity: 0.45 }, memberOnly: { color: colors.muted, fontSize: type.caption, marginTop: spacing.xs }, source: { marginTop: spacing.xl },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.42)", justifyContent: "flex-end" }, sheet: { minHeight: 260, maxHeight: "78%", backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.xl, paddingBottom: 38 }, wordHeader: { flexDirection: "row", justifyContent: "space-between" }, word: { color: colors.ink, fontSize: type.title, fontWeight: "900" }, ipa: { color: colors.muted, fontSize: type.detail, marginTop: spacing.xs }, grammar: { color: colors.brand, fontSize: type.caption, fontWeight: "900", textTransform: "uppercase", marginTop: spacing.lg }, definition: { color: colors.ink, fontSize: 18, lineHeight: 27, fontWeight: "700", marginTop: spacing.sm }, definitionKo: { color: colors.muted, fontSize: type.body, lineHeight: 24, marginTop: spacing.sm }, example: { backgroundColor: colors.canvas, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.lg }, exampleEn: { color: colors.ink, fontSize: type.detail, lineHeight: 21 }, exampleKo: { color: colors.muted, fontSize: type.caption, lineHeight: 19, marginTop: spacing.xs }, modalError: { color: colors.danger, fontSize: type.detail, lineHeight: 21, marginVertical: spacing.lg }, saveButton: { marginTop: spacing.xl }
});
