import { supabase } from "@/lib/supabase";
import { getPublicApi } from "@/services/api";
import type { MeetupAttendee, MeetupSummary } from "@/types/domain";

const MEETUP_PAGE_SIZE = 50;
const MAX_MEETUPS = 500;

interface PublicMeetupEvent {
  id: string;
  title?: string;
  description?: string;
  date?: string;
  time?: string;
  duration_minutes?: number;
  max_participants?: number;
  image_urls?: string[];
  location_name?: string;
  location_address?: string;
  participants?: string[];
  leaders?: string[];
}

interface PublicMeetupEventsPage {
  events: PublicMeetupEvent[];
  lastDoc: number | null;
}

interface PublicUserRow {
  uid: string;
  display_name: string | null;
  photo_url: string | null;
}

function meetupDateTime(event: PublicMeetupEvent): string | null {
  if (!event.date) return null;

  const date = event.date.trim();
  const time = event.time?.trim();
  if (!time) return date;

  // The public API intentionally serializes meetup times in Asia/Seoul.
  // Keep that offset when converting its date/time pair into a mobile timestamp.
  const value = `${date}T${time.length === 5 ? `${time}:00` : time}+09:00`;
  return Number.isNaN(new Date(value).getTime()) ? date : value;
}

function attendeeCount(event: PublicMeetupEvent) {
  return new Set([...(event.participants ?? []), ...(event.leaders ?? [])]).size;
}

function attendeeIds(event: PublicMeetupEvent) {
  return Array.from(new Set([...(event.leaders ?? []), ...(event.participants ?? [])].filter(Boolean)));
}

async function attendeeProfiles(ids: string[]) {
  const profiles = new Map<string, PublicUserRow>();
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));

  for (let index = 0; index < uniqueIds.length; index += 100) {
    const { data, error } = await supabase
      .from("public_users")
      .select("uid,display_name,photo_url")
      .in("uid", uniqueIds.slice(index, index + 100));

    if (error) {
      // Attendance remains available even if profile images cannot be loaded.
      console.warn("Unable to load public attendee profiles", error.message);
      return profiles;
    }

    (data ?? []).forEach((row) => {
      if (typeof row.uid === "string") {
        profiles.set(row.uid, row as PublicUserRow);
      }
    });
  }

  return profiles;
}

function mapAttendees(event: PublicMeetupEvent, profiles: Map<string, PublicUserRow>): MeetupAttendee[] {
  const leaderIds = new Set((event.leaders ?? []).filter(Boolean));
  return attendeeIds(event).map((uid) => {
    const profile = profiles.get(uid);
    return {
      uid,
      displayName: profile?.display_name || `Member ${uid.slice(0, 6)}`,
      photoUrl: profile?.photo_url?.replace(/^http:\/\//, "https://") ?? null,
      isLeader: leaderIds.has(uid)
    };
  });
}

function sortNewestFirst(left: MeetupSummary, right: MeetupSummary) {
  const leftTime = left.dateTime ? new Date(left.dateTime).getTime() : Number.NEGATIVE_INFINITY;
  const rightTime = right.dateTime ? new Date(right.dateTime).getTime() : Number.NEGATIVE_INFINITY;
  return rightTime - leftTime;
}

function mapMeetup(event: PublicMeetupEvent, profiles: Map<string, PublicUserRow>): MeetupSummary {
  return {
    id: event.id,
    title: event.title ?? "1 Cup Meetup",
    description: event.description ?? "",
    dateTime: meetupDateTime(event),
    durationMinutes: event.duration_minutes ?? null,
    maxParticipants: event.max_participants ?? null,
    currentParticipants: attendeeCount(event),
    imageUrl: event.image_urls?.[0] ?? null,
    locationName: event.location_name ?? null,
    locationAddress: event.location_address ?? null,
    attendees: mapAttendees(event, profiles)
  };
}

export async function getMeetups(): Promise<MeetupSummary[]> {
  const events: PublicMeetupEvent[] = [];
  let offset = 0;

  while (events.length < MAX_MEETUPS) {
    const page = await getPublicApi<PublicMeetupEventsPage>(
      `/api/meetup/events?offset=${offset}&limit=${MEETUP_PAGE_SIZE}`
    );
    events.push(...(page.events ?? []));

    if (page.lastDoc === null || page.lastDoc <= offset || page.events.length === 0) break;
    offset = page.lastDoc;
  }

  const profiles = await attendeeProfiles(events.flatMap(attendeeIds));
  return events.slice(0, MAX_MEETUPS).map((event) => mapMeetup(event, profiles)).sort(sortNewestFirst);
}

export async function getMeetup(id: string): Promise<MeetupSummary> {
  const event = await getPublicApi<PublicMeetupEvent>(`/api/meetup/events/${encodeURIComponent(id)}`);
  return mapMeetup(event, await attendeeProfiles(attendeeIds(event)));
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

export async function hasParticipatedInMeetup(userId: string) {
  const { data, error } = await supabase
    .from("meetup_participants")
    .select("meetup_id")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}
