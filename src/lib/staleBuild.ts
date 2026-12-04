/**
 * Every deploy renames the page files (content hashes), and the server answers an old name with
 * the app's HTML. A tab opened before the deploy then fails to open a page ("Failed to fetch
 * dynamically imported module"). Reload once to get the new build instead of an error screen.
 */
const KEY = "audiotwin-build-reload";
const STALE =
  /dynamically imported module|Importing a module script failed|module script|Unable to preload/i;

/** Reloads unless it already did in the last 10 s (then the file is really missing: show it). */
export function reloadForNewBuild(): boolean {
  if (typeof window === "undefined") return false;
  const last = Number(sessionStorage.getItem(KEY) ?? 0);
  if (Date.now() - last < 10_000) return false;
  sessionStorage.setItem(KEY, String(Date.now()));
  window.location.reload();
  return true;
}

/** A code-split route page; a missing file from an older build reloads the app once. */
export async function page<T>(load: () => Promise<{ default: T }>): Promise<{ Component: T }> {
  try {
    return { Component: (await load()).default };
  } catch (error) {
    // While the page reloads, never settle, so no error screen flashes first.
    if (STALE.test(String(error)) && reloadForNewBuild()) return new Promise(() => {});
    throw error;
  }
}

/** Vite's own signal for a missing preloaded file (CSS or a shared chunk). */
export function watchForNewBuild() {
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadForNewBuild()) event.preventDefault();
  });
}
