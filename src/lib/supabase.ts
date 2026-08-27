import "react-native-url-polyfill/auto";

import * as SecureStore from "expo-secure-store";
import { createClient, processLock } from "@supabase/supabase-js";

import { getEnvironmentOrNull } from "@/config/env";

const environment = getEnvironmentOrNull();

let didWarnAboutUnavailableSecureStore = false;

async function isSecureStoreAvailable() {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

function warnAboutUnavailableSecureStore() {
  if (didWarnAboutUnavailableSecureStore) return;
  didWarnAboutUnavailableSecureStore = true;
  console.warn(
    "SecureStore is unavailable in this development client. The session will be kept only in memory until the native module is available."
  );
}

const secureStorage = {
  async getItem(key: string) {
    if (!(await isSecureStoreAvailable())) {
      warnAboutUnavailableSecureStore();
      return null;
    }

    return SecureStore.getItemAsync(key);
  },
  async setItem(key: string, value: string) {
    if (!(await isSecureStoreAvailable())) {
      warnAboutUnavailableSecureStore();
      return;
    }

    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY
    });
  },
  async removeItem(key: string) {
    if (!(await isSecureStoreAvailable())) return;
    await SecureStore.deleteItemAsync(key);
  }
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
