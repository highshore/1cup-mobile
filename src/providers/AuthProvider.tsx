import type { Session, User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { supabase } from "@/lib/supabase";
import { sendPhoneOtp, verifyPhoneOtp } from "@/services/api";
import type { AppUser } from "@/types/domain";

interface AuthValue {
  session: Session | null;
  user: AppUser | null;
  loading: boolean;
  sendOtp: (phone: string) => Promise<void>;
  verifyOtp: (phone: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

function mapUser(authUser: User, raw: unknown): AppUser {
  const row = (Array.isArray(raw) ? raw[0] : raw) as Record<string, unknown> | null;
  const meta = authUser.user_metadata as Record<string, unknown>;
  const value = (key: string) => row?.[key];
  const string = (key: string) => (typeof value(key) === "string" ? (value(key) as string) : null);
  const photo = string("photo_url") ??
    (typeof meta.avatar_url === "string" ? meta.avatar_url : null) ??
    (typeof meta.picture === "string" ? meta.picture : null);

  return {
    uid: string("uid") ?? authUser.id,
    authId: authUser.id,
    email: string("email") ?? authUser.email ?? null,
    displayName: string("display_name") ??
      (typeof meta.name === "string" ? meta.name : null) ??
      (typeof meta.full_name === "string" ? meta.full_name : null),
    phoneNumber: string("phone"),
    photoUrl: photo?.replace(/^http:\/\//, "https://") ?? null,
    hasActiveSubscription: value("has_active_subscription") === true,
    accountStatus: string("account_status") ?? "user",
    isGdgMember: value("gdg_member") === true,
    onboardingCompletedAt: string("onboarding_completed_at")
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const mounted = useRef(true);

  const hydrate = useCallback(async (nextSession: Session | null) => {
    if (!mounted.current) return;
    setSession(nextSession);
    if (!nextSession) {
      setUser(null);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.rpc("current_user_row");
    if (!mounted.current) return;
    if (error) {
      // Session remains valid even if profile hydration has a transient failure.
      setUser(mapUser(nextSession.user, null));
    } else {
      setUser(mapUser(nextSession.user, data));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    mounted.current = true;
    void supabase.auth.getSession().then(({ data }) => hydrate(data.session));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setTimeout(() => void hydrate(nextSession), 0);
    });

    const appStateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });

    return () => {
      mounted.current = false;
      listener.subscription.unsubscribe();
      appStateSubscription.remove();
      supabase.auth.stopAutoRefresh();
    };
  }, [hydrate]);

  const value = useMemo<AuthValue>(() => ({
    session,
    user,
    loading,
    sendOtp: async (phone) => {
      await sendPhoneOtp(phone);
    },
    verifyOtp: async (phone, code) => {
      const tokens = await verifyPhoneOtp(phone, code);
      const { error } = await supabase.auth.setSession(tokens);
      if (error) throw error;
    },
    logout: async () => {
      const { error } = await supabase.auth.signOut();
      if (error) await supabase.auth.signOut({ scope: "local" });
    },
    refreshProfile: async () => {
      const { data } = await supabase.auth.getSession();
      await hydrate(data.session);
    }
  }), [hydrate, loading, session, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
