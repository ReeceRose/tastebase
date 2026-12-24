import { daysBetween } from "@/lib/utils/menus";

// "Today", "Yesterday", "Tue" within a week, then "Oct 14". Both days are
// YYYY-MM-DD, so the server's time zone never matters.
export function formatActivityDay(day: string, today: string): string {
  const days = daysBetween(day, today);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  const date = new Date(`${day}T12:00:00Z`);
  if (days < 7) {
    return date.toLocaleDateString("en-CA", {
      timeZone: "UTC",
      weekday: "short",
    });
  }
  return date.toLocaleDateString("en-CA", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });
}
