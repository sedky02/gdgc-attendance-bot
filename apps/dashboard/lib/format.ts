export function formatDuration(ms: number): string {
  if (ms > 0 && ms < 60_000) {
    return "<1m";
  }
  const totalMinutes = Math.round(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h${minutes.toString().padStart(2, "0")}` : `${minutes}m`;
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(date: Date): string {
  return `${formatDate(date)} · ${formatTime(date)}`;
}

/** An event's title, or the name of the meeting's type. */
export function meetingLabel(
  meeting: { event: { title: string } | null; meetingType: string | null },
  typeNames: Record<string, string>,
): string {
  if (meeting.event) {
    return meeting.event.title;
  }
  return (meeting.meetingType && typeNames[meeting.meetingType]) || "Meeting";
}
