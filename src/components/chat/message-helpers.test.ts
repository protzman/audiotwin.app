import { describe, it, expect } from "vite-plus/test";
import { startsTimeGroup, formatMessageTime } from "./message-helpers";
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
  it("starts the first group and separates messages five minutes apart", () => {
    expect(startsTimeGroup(undefined, 100)).toBe(true);
    expect(startsTimeGroup(100, 300099)).toBe(false);
    expect(startsTimeGroup(100, 300100)).toBe(true);
  });
  it("formats a timestamp in the user's locale", () => {
    expect(formatMessageTime(1700000000000)).toBe(
      new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(1700000000000),
    );
  });
});
