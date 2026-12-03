import { locale } from "@/lib/i18n";

export function startsTimeGroup(previous: number | undefined, current: number) {
  return previous === undefined || current - previous >= 5 * 60 * 1000;
}

export function formatMessageTime(milliseconds: number) {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(milliseconds);
}
