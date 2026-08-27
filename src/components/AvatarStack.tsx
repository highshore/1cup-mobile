import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/theme/tokens";
import type { MeetupAttendee } from "@/types/domain";

interface AvatarStackProps {
  attendees: MeetupAttendee[];
  size?: number;
  maxVisible?: number;
  dimmed?: boolean;
  onPressAttendee?: ((uid: string) => void) | undefined;
}

function avatarColor(uid: string, isLeader: boolean) {
  const palette = isLeader
    ? ["#9c27b0", "#673ab7", "#3f51b5"]
    : ["#2196f3", "#03a9f4", "#00bcd4", "#009688", "#4caf50"];
  let hash = 0;
  for (let index = 0; index < uid.length; index += 1) {
    hash = ((hash << 5) - hash + uid.charCodeAt(index)) | 0;
  }
  return palette[Math.abs(hash) % palette.length];
}

function initials(name: string) {
  const value = name.trim();
  return Array.from(value || "?").slice(0, 2).join("").toUpperCase();
}

function MemberAvatar({ attendee, size, index, onPressAttendee }: { attendee: MeetupAttendee; size: number; index: number; onPressAttendee?: ((uid: string) => void) | undefined }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = attendee.photoUrl && !imageFailed
    ? <Image source={{ uri: attendee.photoUrl }} style={styles.image} onError={() => setImageFailed(true)} />
    : <Text style={[styles.initials, { fontSize: Math.max(10, Math.round(size * 0.36)) }]}>{initials(attendee.displayName)}</Text>;
  const itemStyle = [
    styles.avatar,
    {
      width: size,
      height: size,
      borderRadius: size / 2,
      marginLeft: index === 0 ? 0 : Math.round(-size * 0.36),
      zIndex: 20 - index,
      backgroundColor: avatarColor(attendee.uid, attendee.isLeader)
    }
  ];

  if (!onPressAttendee) return <View style={itemStyle}>{image}</View>;

  return <Pressable accessibilityRole="button" accessibilityLabel={`${attendee.displayName} 프로필 보기`} onPress={(event) => { event.stopPropagation(); onPressAttendee(attendee.uid); }} style={({ pressed }) => [itemStyle, pressed && styles.pressed]}>{image}</Pressable>;
}

export function AvatarStack({ attendees, size = 30, maxVisible = 5, dimmed = false, onPressAttendee }: AvatarStackProps) {
  const visible = attendees.slice(0, maxVisible);
  const more = attendees.length - visible.length;
  if (visible.length === 0) return null;

  return <View style={[styles.stack, dimmed && styles.dimmed]}>
    {visible.map((attendee, index) => <MemberAvatar key={attendee.uid} attendee={attendee} size={size} index={index} onPressAttendee={onPressAttendee} />)}
    {more > 0 ? <View style={[styles.more, { width: size, height: size, borderRadius: size / 2, marginLeft: Math.round(-size * 0.36) }]}><Text style={[styles.moreText, { fontSize: Math.max(10, Math.round(size * 0.32))}]}>+{more}</Text></View> : null}
  </View>;
}

const styles = StyleSheet.create({
  stack: { flexDirection: "row", alignItems: "center", minWidth: 0 },
  avatar: { alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 2, borderColor: colors.surface },
  image: { width: "100%", height: "100%" },
  initials: { color: colors.white, fontWeight: "900" },
  more: { alignItems: "center", justifyContent: "center", backgroundColor: colors.paper, borderWidth: 2, borderColor: colors.surface, zIndex: 0 },
  moreText: { color: colors.ink, fontWeight: "900" },
  pressed: { opacity: 0.72 },
  dimmed: { opacity: 0.7 }
});
