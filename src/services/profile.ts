import { supabase } from "@/lib/supabase";

export interface PublicProfile {
  uid: string;
  displayName: string;
  photoUrl: string | null;
  bio: string | null;
  work: string | null;
  school: string | null;
  location: string | null;
  interests: string | null;
  likedByMe: boolean;
  likesMe: boolean;
  isMutual: boolean;
}

export interface Connection {
  uid: string;
  displayName: string;
  photoUrl: string | null;
  connectedAt: string;
}

export interface MyProfile {
  uid: string;
  displayName: string;
  photoUrl: string | null;
  phone: string | null;
  email: string | null;
  bio: string;
  work: string;
  school: string;
  nationality: string;
  interests: string;
  profilePublic: boolean;
  createdAt: string | null;
  accountStatus: string;
  hasActiveSubscription: boolean;
  subscriptionStartDate: string | null;
  subscriptionEndDate: string | null;
  billingCancelled: boolean;
}

function stringValue(row: Record<string, unknown>, key: string) {
  return typeof row[key] === "string" ? row[key] as string : null;
}

export async function getMyProfile(): Promise<MyProfile> {
  const { data, error } = await supabase.rpc("current_user_row");
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
  if (!row || typeof row.uid !== "string") throw new Error("Profile not found");

  return {
    uid: row.uid,
    displayName: stringValue(row, "display_name") || "1 Cup Member",
    photoUrl: stringValue(row, "photo_url")?.replace(/^http:\/\//, "https://") ?? null,
    phone: stringValue(row, "phone"),
    email: stringValue(row, "email"),
    bio: stringValue(row, "bio") || "",
    work: stringValue(row, "work") || "",
    school: stringValue(row, "school") || "",
    nationality: stringValue(row, "nationality") || "",
    interests: stringValue(row, "interests") || "",
    profilePublic: row.profile_public !== false,
    createdAt: stringValue(row, "created_at"),
    accountStatus: stringValue(row, "account_status") || "user",
    hasActiveSubscription: row.has_active_subscription === true,
    subscriptionStartDate: stringValue(row, "subscription_start_date"),
    subscriptionEndDate: stringValue(row, "subscription_end_date"),
    billingCancelled: row.billing_cancelled === true
  };
}

export async function getPublicProfile(uid: string): Promise<PublicProfile> {
  const { data, error } = await supabase.from("public_users").select("uid,display_name,photo_url").eq("uid", uid).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Profile not found");
  const { data: connection } = await supabase.rpc("profile_like_state", { p_profile_user_id: uid });
  const state = (Array.isArray(connection) ? connection[0] : connection) as Record<string, unknown> | null;
  return {
    uid: data.uid,
    displayName: data.display_name || `Member ${uid.slice(0, 6)}`,
    photoUrl: data.photo_url?.replace(/^http:\/\//, "https://") ?? null,
    // Detailed fields are intentionally not in public_users. The canonical web API
    // reveals them only to the owner or a mutual connection through a service-role
    // projection; native Bearer support is tracked in the parity audit.
    bio: null,
    work: null,
    school: null,
    location: null,
    interests: null,
    likedByMe: state?.liked_by_me === true,
    likesMe: state?.likes_me === true,
    isMutual: state?.mutual === true
  };
}

export async function toggleProfileLike(uid: string) {
  const { error } = await supabase.rpc("toggle_profile_like", { p_profile_user_id: uid });
  if (error) throw error;
}

export async function getConnections(): Promise<Connection[]> {
  const { data, error } = await supabase.rpc("mutual_profile_friends");
  if (error) throw error;
  return (Array.isArray(data) ? data : []).flatMap((raw) => {
    const row = raw as Record<string, unknown>;
    if (typeof row.uid !== "string") return [];
    return [{
      uid: row.uid,
      displayName: typeof row.display_name === "string" ? row.display_name : `Member ${row.uid.slice(0, 6)}`,
      photoUrl: typeof row.photo_url === "string" ? row.photo_url.replace(/^http:\/\//, "https://") : null,
      connectedAt: typeof row.connected_at === "string" ? row.connected_at : ""
    }];
  });
}

export async function updateProfile(uid: string, updates: { display_name?: string; bio?: string; work?: string; school?: string; location?: string; nationality?: string; interests?: string; profile_public?: boolean }) {
  const { error } = await supabase.from("users").update({ ...updates, updated_at: new Date().toISOString() }).eq("uid", uid);
  if (error) throw error;
}
