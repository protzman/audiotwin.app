import type { RouteObject } from "react-router";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import NotFound from "@/pages/NotFound";
import RequireAuth from "@/components/RequireAuth";
import { MapStageLayout } from "@/components/map/MapStage";

// Heavier pages are code-split so the landing page stays tiny.
/** Route table, shared with the build-time prerender of "/" (src/prerender/entry.tsx). */
export const routes: RouteObject[] = [
  {
    Component: MapStageLayout,
    // Lazy pages opened directly (e.g. /faq) render nothing until their chunk arrives.
    HydrateFallback: () => null,
    children: [
      { path: "/", Component: Landing },
      { path: "/login", Component: Login },
      {
        Component: RequireAuth,
        children: [
          {
            path: "/submit",
            lazy: async () => ({ Component: (await import("@/pages/Submit")).default }),
          },
          {
            path: "/taste",
            lazy: async () => ({ Component: (await import("@/pages/Taste")).default }),
          },
          { path: "/me", lazy: async () => ({ Component: (await import("@/pages/Me")).default }) },
          {
            path: "/chat/:chatId?",
            lazy: async () => ({ Component: (await import("@/pages/Chats")).default }),
          },
          {
            path: "/twin/:pairKey",
            lazy: async () => ({ Component: (await import("@/pages/Twin")).default }),
          },
        ],
      },
      {
        path: "/privacy",
        lazy: async () => ({ Component: (await import("@/pages/Privacy")).default }),
      },
      {
        path: "/faq",
        lazy: async () => ({ Component: (await import("@/pages/Faq")).default }),
      },
      {
        path: "/terms",
        lazy: async () => ({ Component: (await import("@/pages/Terms")).default }),
      },
      ...(import.meta.env.DEV
        ? [
            {
              path: "/map-demo",
              lazy: async () => ({ Component: (await import("@/pages/MapDemo")).default }),
            },
          ]
        : []),
      { path: "*", Component: NotFound },
    ],
  },
];
