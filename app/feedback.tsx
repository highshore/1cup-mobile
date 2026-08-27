import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { messageFromError } from "@/lib/errors";
import { useAuth } from "@/providers/AuthProvider";
import { submitFeedback } from "@/services/api";
import { colors, radius, spacing, type } from "@/theme/tokens";

function Rating({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return <View style={styles.stars}>{[1, 2, 3, 4, 5].map((star) => <Pressable key={star} accessibilityRole="button" accessibilityLabel={`${star}점`} onPress={() => onChange(star)} hitSlop={5}><MaterialCommunityIcons name={star <= value ? "star" : "star-outline"} size={34} color={star <= value ? "#e7a900" : colors.muted} /></Pressable>)}</View>;
}

export default function FeedbackScreen() {
  const { user } = useAuth();
  const [meetup, setMeetup] = React.useState(0);
  const [recommend, setRecommend] = React.useState(0);
  const [value, setValue] = React.useState(0);
  const [difficulty, setDifficulty] = React.useState("");
  const [suggestion, setSuggestion] = React.useState("");
  const mutation = useMutation({ mutationFn: () => submitFeedback(user!.uid, { q1_meetup_participation: meetup, q2_recommendation: recommend, q3_disappointment: value, q4_speaking_difficulty: difficulty, q5_improvement_suggestions: suggestion }), onSuccess: () => router.back() });
  return <Screen scroll><Text style={styles.eyebrow}>HELP US GROW</Text><Text style={styles.title}>소중한 의견을 들려주세요</Text><Text style={styles.subtitle}>더 나은 영어 한잔을 만드는 데 활용하겠습니다.</Text><View style={styles.card}><Text style={styles.question}>다음 밋업에도 참가하고 싶나요?</Text><Rating value={meetup} onChange={setMeetup} /></View><View style={styles.card}><Text style={styles.question}>친구에게 추천하고 싶나요?</Text><Rating value={recommend} onChange={setRecommend} /></View><View style={styles.card}><Text style={styles.question}>서비스가 사라지면 아쉬울 것 같나요?</Text><Rating value={value} onChange={setValue} /></View><View style={styles.card}><Text style={styles.question}>영어로 말할 때 가장 어려운 점은 무엇인가요?</Text><TextInput value={difficulty} onChangeText={setDifficulty} multiline placeholder="자유롭게 적어주세요" placeholderTextColor="#aaa69d" style={styles.input} /></View><View style={styles.card}><Text style={styles.question}>개선했으면 하는 점이 있나요?</Text><TextInput value={suggestion} onChangeText={setSuggestion} multiline placeholder="자유롭게 적어주세요" placeholderTextColor="#aaa69d" style={styles.input} /></View>{mutation.isError ? <Text style={styles.error}>{messageFromError(mutation.error)}</Text> : null}<Button label="의견 보내기" loading={mutation.isPending} disabled={!meetup || !recommend || !value} onPress={() => mutation.mutate()} /></Screen>;
}

import React from "react";

const styles = StyleSheet.create({ eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.5, marginTop: spacing.md }, title: { color: colors.ink, fontSize: type.title, fontWeight: "900", lineHeight: 34, marginTop: spacing.sm }, subtitle: { color: colors.muted, fontSize: type.body, lineHeight: 23, marginTop: spacing.sm, marginBottom: spacing.xl }, card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md }, question: { color: colors.ink, fontSize: type.body, fontWeight: "800", lineHeight: 23 }, stars: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.md }, input: { minHeight: 100, backgroundColor: colors.canvas, borderRadius: radius.md, padding: spacing.md, color: colors.ink, fontSize: type.body, textAlignVertical: "top", marginTop: spacing.md }, error: { color: colors.danger, fontSize: type.detail, marginBottom: spacing.md } });
