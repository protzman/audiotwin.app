/** AdSense slot ids, configured per placement in .env (falls back to the house ad when empty). */
export const AD_SLOTS = {
  landing: import.meta.env.VITE_AD_SLOT_LANDING ?? "",
  waiting: import.meta.env.VITE_AD_SLOT_WAITING ?? "",
  chat: import.meta.env.VITE_AD_SLOT_CHAT ?? "",
};
