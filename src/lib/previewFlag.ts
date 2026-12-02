/** DEV-only preview mode flag (see ./preview). Kept separate so startup code doesn't load the fake. */
export const PREVIEW: boolean =
  import.meta.env.DEV &&
  (() => {
    const q = new URLSearchParams(location.search);
    if (q.has("preview")) sessionStorage.setItem("preview", q.get("preview") === "off" ? "" : "1");
    return sessionStorage.getItem("preview") === "1";
  })();
