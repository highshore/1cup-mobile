import { supabase } from "@/lib/supabase";
import type { MeetupSummary } from "@/types/domain";

interface MeetupRow {
  id: string;
  title: string | null;
  description: string | null;
  date_time: string | null;
  duration_minutes: number | null;
  max_participants: number | null;
  current_participants: number | null;
  image_urls: string[] | null;
  location_name: string | null;
  location_address: string | null;
}

function mapMeetup(row: MeetupRow): MeetupSummary {
  return {
    id: row.id,
    title: row.title ?? "1 Cup Meetup",
    description: row.description ?? "",
    dateTime: row.date_time,
    durationMinutes: row.duration_minutes,
    maxParticipants: row.max_participants,
    currentParticipants: row.current_participants ?? 0,
    imageUrl: row.image_urls?.[0] ?? null,
    locationName: row.location_name,
    locationAddress: row.location_address
  };
}

export async function getMeetups(): Promise<MeetupSummary[]> {
  const { data, error } = await supabase
    .from("meetups")
    .select("id,title,description,date_time,duration_minutes,max_participants,current_participants,image_urls,location_name,location_address")
    .order("date_time", { ascending: false, nullsFirst: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []).map((row) => mapMeetup(row as MeetupRow));
}

export async function getMeetup(id: string): Promise<MeetupSummary> {
  const { data, error } = await supabase
    .from("meetups")
    .select("id,title,description,date_time,duration_minutes,max_participants,current_participants,image_urls,location_name,location_address")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Meetup not found");
  return mapMeetup(data as MeetupRow);
}

export async function joinMeetup(meetupId: string, userId: string) {
  const { error } = await supabase.from("meetup_participants").insert({
    meetup_id: meetupId,
    user_id: userId,
    role: "participant"
  });
  if (error) throw error;
}

export async function leaveMeetup(meetupId: string, userId: string) {
  const { error } = await supabase
    .from("meetup_participants")
    .delete()
    .eq("meetup_id", meetupId)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function isMeetupParticipant(meetupId: string, userId: string) {
  const { data, error } = await supabase
    .from("meetup_participants")
    .select("meetup_id")
    .eq("meetup_id", meetupId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}
