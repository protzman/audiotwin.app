import { StrictMode, startTransition } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import "./index.css";
import AuthProvider from "@/components/AuthProvider";
import { Toaster } from "@/components/ui/sonner";
import { router } from "./router";
import PreviewBar from "@/components/PreviewBarLazy";
import ConsentBanner from "@/components/ConsentBanner";
import { detectLocale, loadLocale, locale } from "@/lib/i18n";
import { watchForNewBuild } from "@/lib/staleBuild";

document.documentElement.classList.add("dark");
watchForNewBuild();

const app = (
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>
);

// "/" and "/faq" ship prerendered HTML (scripts/prerender.mjs): adopt it instead of repainting
// it, so what's already on screen stays put. Every other route gets an empty #root. A lazy page
// (the FAQ) must finish loading first, or the first render would be empty and not match.
// The prerender is English: in another language, index.html hides it and we render afresh.
const root = document.getElementById("root")!;

function start() {
  if (root.hasChildNodes() && locale === "en") {
    const hydrate = () => hydrateRoot(root, app);
    if (router.state.initialized) hydrate();
    else {
      const stop = router.subscribe((state) => {
        if (!state.initialized) return;
        stop();
        hydrate();
      });
    }
  } else {
    // As a transition, React renders in small slices like hydration does, instead of one long
    // task that blocks taps (about 600 ms on a slow phone for the translated landing page).
    root.replaceChildren();
    const fresh = createRoot(root);
    startTransition(() => fresh.render(app));
  }

  // Overlays live in their own root so they never differ from the prerendered markup.
  const overlays = document.body.appendChild(document.createElement("div"));
  createRoot(overlays).render(
    <StrictMode>
      <Toaster position="top-center" theme="dark" />
      <PreviewBar />
      <ConsentBanner />
    </StrictMode>,
  );
  requestAnimationFrame(() => document.documentElement.classList.remove("i18n-pending"));
}

void loadLocale(detectLocale()).then(start);
