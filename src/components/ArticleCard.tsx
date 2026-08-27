import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing, type } from "@/theme/tokens";
import type { ArticleSummary } from "@/types/domain";

export function ArticleCard({ article, onPress }: { article: ArticleSummary; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${article.titleEnglish} 기사 읽기`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {article.imageUrl ? <Image source={{ uri: article.imageUrl }} style={styles.image} accessibilityIgnoresInvertColors /> : <View style={styles.fallback}><Text style={styles.fallbackText}>1 CUP</Text></View>}
      <View style={styles.content}>
        <Text style={styles.eyebrow}>BUSINESS ENGLISH</Text>
        <Text numberOfLines={2} style={styles.title}>{article.titleEnglish || article.titleKorean}</Text>
        {article.titleKorean ? <Text numberOfLines={1} style={styles.korean}>{article.titleKorean}</Text> : null}
        {article.excerpt ? <Text numberOfLines={2} style={styles.excerpt}>{article.excerpt}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, overflow: "hidden", marginBottom: spacing.lg },
  pressed: { opacity: 0.84 },
  image: { width: "100%", height: 190, backgroundColor: colors.line },
  fallback: { height: 145, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  fallbackText: { color: colors.brand, fontSize: type.heading, fontWeight: "900", letterSpacing: 4 },
  content: { padding: spacing.lg },
  eyebrow: { color: colors.brand, fontSize: 11, fontWeight: "900", letterSpacing: 1.2, marginBottom: spacing.sm },
  title: { color: colors.ink, fontSize: type.heading, fontWeight: "800", lineHeight: 27 },
  korean: { marginTop: spacing.xs, color: colors.muted, fontSize: type.detail },
  excerpt: { marginTop: spacing.md, color: colors.muted, fontSize: type.detail, lineHeight: 21 }
});

