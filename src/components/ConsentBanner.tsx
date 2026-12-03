import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { getConsent, onConsentChange, setConsent } from "@/lib/consent";
import { t } from "@/lib/i18n";

export default function ConsentBanner() {
  const [open, setOpen] = useState(() => !getConsent());
  const [expanded, setExpanded] = useState(false);
  const [analytics, setAnalytics] = useState(() => getConsent()?.analytics ?? false);
  const [ads, setAds] = useState(() => getConsent()?.ads ?? false);

  useEffect(() => {
    const reopen = () => {
      const c = getConsent();
      setAnalytics(c?.analytics ?? false);
      setAds(c?.ads ?? false);
      setExpanded(true);
      setOpen(true);
    };
    window.addEventListener("audiotwin:consent-settings", reopen);
    const unsubscribe = onConsentChange(() => setOpen(false));
    return () => {
      window.removeEventListener("audiotwin:consent-settings", reopen);
      unsubscribe();
    };
  }, []);

  function save(allowAnalytics: boolean, allowAds: boolean) {
    setConsent({ analytics: allowAnalytics, ads: allowAds });
    setOpen(false);
  }

  if (!open) return null;
  return (
    <section
      data-nosnippet
      aria-label={t.consent.label}
      className="dark fixed inset-x-0 bottom-0 z-40 max-h-[85dvh] overflow-y-auto border-t border-lime-400/30 bg-zinc-950 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-zinc-100 shadow-2xl"
    >
      <div className="mx-auto max-w-3xl space-y-4">
        <h2 className="text-lg font-semibold">{t.consent.title}</h2>
        <p className="text-sm leading-6 text-zinc-300">
          {t.consent.body}{" "}
          <a href="/privacy" className="text-lime-400 underline">
            {t.consent.privacyLink}
          </a>
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          <Button variant="outline" className="min-h-11" onClick={() => save(false, false)}>
            {t.consent.reject}
          </Button>
          <Button variant="outline" className="min-h-11" onClick={() => save(true, true)}>
            {t.consent.accept}
          </Button>
          <Button
            variant="outline"
            className="min-h-11"
            aria-expanded={expanded}
            aria-controls="consent-options"
            onClick={() => setExpanded(!expanded)}
          >
            {t.consent.choose}
          </Button>
        </div>
        {expanded && (
          <div id="consent-options" className="space-y-3 border-t border-zinc-800 pt-3">
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
              <span>{t.consent.analytics}</span>
              <Switch checked={analytics} onCheckedChange={setAnalytics} />
            </label>
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
              <span>{t.consent.ads}</span>
              <Switch checked={ads} onCheckedChange={setAds} />
            </label>
            <Button
              variant="outline"
              className="min-h-11 w-full"
              onClick={() => save(analytics, ads)}
            >
              {t.consent.save}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
