import { z } from "zod";

const schema = z.object({
  supabaseUrl: z.string().url(),
  supabaseAnonKey: z.string().min(20),
  webUrl: z.string().url()
});

export type AppEnvironment = z.infer<typeof schema>;

let cached: AppEnvironment | null = null;

export function getEnvironment(): AppEnvironment {
  if (cached) return cached;

  cached = schema.parse({
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    webUrl: process.env.EXPO_PUBLIC_WEB_URL ?? "https://1cupenglish.com"
  });
  return cached;
}

export function getEnvironmentError(): string | null {
  try {
    getEnvironment();
    return null;
  } catch {
    return "Copy .env.example to .env.local and add the existing 1cup Supabase public client values.";
  }
}

export function getEnvironmentOrNull(): AppEnvironment | null {
  try {
    return getEnvironment();
  } catch {
    return null;
  }
}
