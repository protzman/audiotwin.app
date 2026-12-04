import { describe, expect, it } from "vite-plus/test";
import { page } from "./staleBuild";

describe("page", () => {
  it("returns the module's default export as the route component", async () => {
    const Component = () => null;
    expect(await page(async () => ({ default: Component }))).toEqual({ Component });
  });

  it("rethrows when it can't reload (no window, as in the prerender)", async () => {
    const stale = new TypeError("Failed to fetch dynamically imported module: /assets/Chats-x.js");
    await expect(page(() => Promise.reject(stale))).rejects.toBe(stale);
  });
});
