import { useEffect } from "react";

/**
 * Pins full-screen layouts (chat) to the *visible* viewport so the composer stays right above
 * the on-screen keyboard. iOS Safari doesn't shrink the layout viewport (or dvh) when the
 * keyboard opens, so we track window.visualViewport and expose it as CSS vars:
 *   --app-h   visible height   --app-top   visible offset from the top of the page
 */
export function useAppHeight(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    const vv = window.visualViewport;
    const update = () => {
      root.style.setProperty("--app-h", `${vv ? vv.height : window.innerHeight}px`);
      root.style.setProperty("--app-top", `${vv ? vv.offsetTop : 0}px`);
    };
    update();
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      root.style.removeProperty("--app-h");
      root.style.removeProperty("--app-top");
    };
  }, [enabled]);
}
