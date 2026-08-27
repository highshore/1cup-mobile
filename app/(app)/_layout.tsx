import { Redirect, Stack } from "expo-router";

import { StateView } from "@/components/StateView";
import { useAuth } from "@/providers/AuthProvider";

export default function AppLayout() {
  const { user, loading } = useAuth();
  if (loading) return <StateView kind="loading" />;
  if (!user) return <Redirect href="/(auth)/login" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}

