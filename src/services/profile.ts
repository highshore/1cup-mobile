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

export async function updateProfile(uid: string, updates: { display_name?: string; bio?: string; work?: string; school?: string; location?: string; interests?: string; profile_public?: boolean }) {
  const { error } = await supabase.from("users").update({ ...updates, updated_at: new Date().toISOString() }).eq("uid", uid);
  if (error) throw error;
}
