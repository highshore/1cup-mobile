import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";

import { colors } from "@/theme/tokens";

const icon = (name: React.ComponentProps<typeof MaterialCommunityIcons>["name"]) =>
  ({ color, size }: { color: ColorValue; size: number }) => <MaterialCommunityIcons name={name} color={color} size={size} />;

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.brand,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.line, height: 66, paddingBottom: 8, paddingTop: 6 },
      tabBarLabelStyle: { fontSize: 11, fontWeight: "700" }
    }}>
      <Tabs.Screen name="home" options={{ title: "밋업", tabBarIcon: icon("account-group-outline") }} />
      <Tabs.Screen name="articles" options={{ title: "읽기", tabBarIcon: icon("newspaper-variant-outline") }} />
      <Tabs.Screen name="meetups" options={{ href: null }} />
      <Tabs.Screen name="vocabulary" options={{ title: "단어장", tabBarIcon: icon("book-open-page-variant-outline") }} />
      <Tabs.Screen name="messages" options={{ title: "메시지", tabBarIcon: icon("message-outline") }} />
      <Tabs.Screen name="profile" options={{ title: "프로필", tabBarIcon: icon("account-circle-outline") }} />
    </Tabs>
  );
}
