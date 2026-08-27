import { Redirect } from "expo-router";

import { StateView } from "@/components/StateView";
import { useAuth } from "@/providers/AuthProvider";

export default function Index() {
  const { loading, user } = useAuth();
  if (loading) return <StateView kind="loading" title="영어 한잔을 준비하고 있어요" />;
  return <Redirect href={user ? "/(app)/(tabs)/home" : "/(auth)/login"} />;
}

