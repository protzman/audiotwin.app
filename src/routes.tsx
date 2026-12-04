import type { RouteObject } from "react-router";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import NotFound from "@/pages/NotFound";
import RequireAuth from "@/components/RequireAuth";
import { MapStageLayout } from "@/components/map/MapStage";
import { page } from "@/lib/staleBuild";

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
            lazy: () => page(() => import("@/pages/Submit")),
          },
          {
            path: "/taste",
            lazy: () => page(() => import("@/pages/Taste")),
          },
          { path: "/me", lazy: () => page(() => import("@/pages/Me")) },
          {
            path: "/chat/:chatId?",
            lazy: () => page(() => import("@/pages/Chats")),
          },
          {
            path: "/twin/:pairKey",
            lazy: () => page(() => import("@/pages/Twin")),
          },
        ],
      },
      {
        path: "/privacy",
        lazy: () => page(() => import("@/pages/Privacy")),
      },
      {
        path: "/faq",
        lazy: () => page(() => import("@/pages/Faq")),
      },
      {
        path: "/safety",
        lazy: () => page(() => import("@/pages/Safety")),
      },
      {
        path: "/compare",
        lazy: () => page(() => import("@/pages/Compare")),
      },
      {
        path: "/terms",
        lazy: () => page(() => import("@/pages/Terms")),
      },
      ...(import.meta.env.DEV
        ? [
            {
              path: "/map-demo",
              lazy: () => page(() => import("@/pages/MapDemo")),
            },
          ]
        : []),
      { path: "*", Component: NotFound },
    ],
  },
];
