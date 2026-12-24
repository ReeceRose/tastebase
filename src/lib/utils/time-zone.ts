export const TIME_ZONE_COOKIE = "tz";
export const DEFAULT_TIME_ZONE = "UTC";

export function isValidTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export function resolveTimeZone(zone: string | null): string {
  return zone && isValidTimeZone(zone) ? zone : DEFAULT_TIME_ZONE;
}

// "YYYY-MM-DD" for the day a moment falls on in a time zone
export function dayKeyIn(date: Date, zone: string): string {
  return new Date(date).toLocaleDateString("en-CA", { timeZone: zone });
}

// Midday on a calendar day in a time zone, so the moment falls on that day
// for people living there. Two passes settle any daylight saving change.
export function noonIn(day: string, zone: string): Date {
  const target = Date.parse(`${day}T12:00:00.000Z`);
  let moment = target;
  for (let pass = 0; pass < 2; pass++) {
    const shown = new Date(moment)
      .toLocaleString("sv-SE", { timeZone: zone })
      .replace(" ", "T");
    moment += target - Date.parse(`${shown}.000Z`);
  }
  return new Date(moment);
}
