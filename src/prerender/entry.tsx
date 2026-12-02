/**
 * Build-time only: renders the signed-out landing page to static HTML (see scripts/prerender.mjs)
 * so the headline paints straight from index.html, before any JavaScript has downloaded.
 * main.tsx then hydrates it, so it must render exactly what the client renders for "/".
 */
import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { routes } from "@/routes";

export async function render() {
  const handler = createStaticHandler(routes);
  const context = await handler.query(new Request("https://audiotwin.app/"));
  if (context instanceof Response) throw new Error("prerender: / redirected");
  const router = createStaticRouter(handler.dataRoutes, context);
  return renderToString(<StaticRouterProvider router={router} context={context} hydrate={false} />);
}
