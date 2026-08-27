import "react-native-url-polyfill/auto";

import * as SecureStore from "expo-secure-store";
import { createClient, processLock } from "@supabase/supabase-js";

import { getEnvironmentOrNull } from "@/config/env";

const environment = getEnvironmentOrNull();

const secureStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) =>
    SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY
    }),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key)
};

// A non-routable placeholder keeps module evaluation deterministic on CI and lets the
// root layout render a useful configuration error. No request is issued while config
// is missing because the auth provider is disabled by the layout.
export const supabase = createClient(
  environment?.supabaseUrl ?? "https://invalid.supabase.co",
  environment?.supabaseAnonKey ?? "invalid-public-key-for-configuration-screen",
  {
    auth: {
      storage: secureStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      lock: processLock
    }
  }
);

export const isSupabaseConfigured = environment !== null;

