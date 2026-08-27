import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";

import { getEnvironmentError } from "@/config/env";
import { AppProviders } from "@/providers/AppProviders";
import { colors, spacing, type } from "@/theme/tokens";

export default function RootLayout() {
  const environmentError = getEnvironmentError();
  if (environmentError) {
    return (
      <View style={styles.config}>
        <Text style={styles.configEyebrow}>1 CUP MOBILE</Text>
        <Text style={styles.configTitle}>환경 설정이 필요합니다</Text>
        <Text style={styles.configBody}>{environmentError}</Text>
      </View>
    );
  }

  return (
    <AppProviders>
      <StatusBar style="dark" />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.paper },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: "800" },
        headerBackButtonDisplayMode: "minimal",
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.canvas }
      }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
        <Stack.Screen name="article/[articleId]" options={{ title: "Article" }} />
        <Stack.Screen name="meetup/[id]" options={{ title: "Meetup" }} />
        <Stack.Screen name="messages/[conversationId]" options={{ title: "메시지" }} />
        <Stack.Screen name="profile/[uid]" options={{ title: "프로필" }} />
        <Stack.Screen name="profile/connections" options={{ title: "내 네트워크" }} />
        <Stack.Screen name="vocabulary/decks/[deckId]" options={{ title: "단어장" }} />
        <Stack.Screen name="notifications" options={{ title: "알림" }} />
        <Stack.Screen name="feedback" options={{ title: "의견 보내기" }} />
      </Stack>
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  config: { flex: 1, backgroundColor: colors.canvas, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  configEyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 2 },
  configTitle: { color: colors.ink, fontSize: type.title, fontWeight: "900", marginTop: spacing.md, textAlign: "center" },
  configBody: { color: colors.muted, fontSize: type.body, lineHeight: 24, marginTop: spacing.md, textAlign: "center", maxWidth: 420 }
});
