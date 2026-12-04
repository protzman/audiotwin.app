import { locale } from "@/lib/i18n";

/** A date line goes above the first message and the first message of each new day. */
export function startsTimeGroup(previous: number | undefined, current: number) {
  return (
    previous === undefined || new Date(previous).toDateString() !== new Date(current).toDateString()
  );
}

export function formatMessageTime(milliseconds: number) {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(milliseconds);
}

/** Time of day only, e.g. "2:41 PM", under the last bubble of a run. */
export function formatClock(milliseconds: number) {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(
    milliseconds,
  );
}
