/**
 * Build-time only: renders public pages ("/" and "/faq") to static HTML (see
 * scripts/prerender.mjs) so they paint, and can be read by crawlers, before any JavaScript runs.
 * main.tsx then hydrates them, so they must render exactly what the client renders.
 */
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { routes } from "@/routes";

// Titles and descriptions, shared with the app's runtime <RouteSeo>.
// Build-time module, never hot-reloaded.
// eslint-disable-next-line react/only-export-components
export { PAGES } from "@/lib/seoPages";

export async function render(path = "/") {
  const handler = createStaticHandler(routes);
  const context = await handler.query(new Request(`https://audiotwin.app${path}`));
  if (context instanceof Response) throw new Error(`prerender: ${path} redirected`);
  const router = createStaticRouter(handler.dataRoutes, context);
  return renderToString(<StaticRouterProvider router={router} context={context} hydrate={false} />);
}
