/** Buy Me a Coffee (or any tip page) from VITE_TIP_URL. Empty in production when unset. */
export const TIP_URL =
  import.meta.env.VITE_TIP_URL || (import.meta.env.DEV ? "https://buymeacoffee.com/" : "");
