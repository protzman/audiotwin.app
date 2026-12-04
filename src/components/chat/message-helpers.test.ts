import { describe, it, expect } from "vite-plus/test";
import { continuesRun, formatMessageTime, RUN_GAP, startsTimeGroup } from "./message-helpers";
import { messageBodySchema, reportReasonSchema } from "@/lib/chat-validation";

describe("chat validation", () => {
  it("trims messages while preserving internal line breaks", () => {
    expect(messageBodySchema.parse("  hi\nthere  ")).toBe("hi\nthere");
  });
  it("rejects empty and oversized messages at the shared limit", () => {
    expect(messageBodySchema.safeParse(" \n ").success).toBe(false);
    expect(messageBodySchema.safeParse("a".repeat(1000)).success).toBe(true);
    expect(messageBodySchema.safeParse("a".repeat(1001)).success).toBe(false);
  });
  it("requires a report reason of at most 500 characters", () => {
    expect(reportReasonSchema.safeParse(" ").success).toBe(false);
    expect(reportReasonSchema.safeParse("a".repeat(500)).success).toBe(true);
    expect(reportReasonSchema.safeParse("a".repeat(501)).success).toBe(false);
  });
});
describe("message time groups", () => {
  it("starts the first group and each new day", () => {
    const noon = new Date(2026, 11, 4, 12, 0).getTime();
    expect(startsTimeGroup(undefined, noon)).toBe(true);
    expect(startsTimeGroup(noon, noon + 5 * 60 * 60 * 1000)).toBe(false);
    const late = new Date(2026, 11, 4, 23, 50).getTime();
    expect(startsTimeGroup(late, late + 20 * 60 * 1000)).toBe(true);
  });
  it("formats a timestamp in the user's locale", () => {
    expect(formatMessageTime(1700000000000)).toBe(
      new Intl.DateTimeFormat("en", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(1700000000000),
    );
  });
});

describe("continuesRun", () => {
  const at = Date.UTC(2026, 11, 4, 15, 0);
  const a = (offset: number, senderId = "a") => ({ senderId, at: offset < 0 ? 0 : at + offset });

  it("groups one person's messages within five minutes", () => {
    expect(continuesRun(a(0), a(60_000))).toBe(true);
    expect(continuesRun(a(0), a(RUN_GAP))).toBe(true);
    expect(continuesRun(a(0), a(RUN_GAP + 1))).toBe(false);
  });

  it("starts a new run for another sender or a new day", () => {
    expect(continuesRun(a(0), a(1000, "b"))).toBe(false);
    const late = { senderId: "a", at: Date.UTC(2026, 11, 4, 23, 58) };
    const early = { senderId: "a", at: Date.UTC(2026, 11, 5, 0, 1) };
    expect(continuesRun(late, early)).toBe(
      new Date(late.at).toDateString() === new Date(early.at).toDateString(),
    );
  });

  it("keeps a message that is still sending in the run", () => {
    expect(continuesRun(a(0), a(-1))).toBe(true);
  });
});
