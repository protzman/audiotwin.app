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

/** Messages closer together than this, from the same person, share one timestamp (like Slack). */
export const RUN_GAP = 5 * 60 * 1000;

/**
 * Whether `next` continues `prev`'s run: same sender, same day, at most RUN_GAP apart. A message
 * still sending has no time yet (0) and stays in the run, so the time doesn't jump around.
 */
export function continuesRun(
  prev: { senderId: string; at: number },
  next: { senderId: string; at: number },
) {
  if (prev.senderId !== next.senderId) return false;
  if (!prev.at || !next.at) return true;
  return next.at - prev.at <= RUN_GAP && !startsTimeGroup(prev.at, next.at);
}
