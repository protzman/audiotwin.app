import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import "./index.css";
import AuthProvider from "@/components/AuthProvider";
import { Toaster } from "@/components/ui/sonner";
import { router } from "./router";
import PreviewBar from "@/components/PreviewBarLazy";
import ConsentBanner from "@/components/ConsentBanner";

document.documentElement.classList.add("dark");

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
const root = document.getElementById("root")!;
if (root.hasChildNodes()) {
  const hydrate = () => hydrateRoot(root, app);
  if (router.state.initialized) hydrate();
  else {
    const stop = router.subscribe((state) => {
      if (!state.initialized) return;
      stop();
      hydrate();
    });
  }
} else createRoot(root).render(app);

// Overlays live in their own root so they never differ from the prerendered markup.
const overlays = document.body.appendChild(document.createElement("div"));
createRoot(overlays).render(
  <StrictMode>
    <Toaster position="top-center" theme="dark" />
    <PreviewBar />
    <ConsentBanner />
  </StrictMode>,
);
