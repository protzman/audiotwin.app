import { useEffect, useState } from "react";
import Page from "@/components/Page";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

/**
 * Loading screen for data that must come from the server. If it takes over 10 s (offline, an
 * ad/privacy blocker on Firestore, a blocked API key), say so instead of spinning forever.
 */
export default function Connecting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 10_000);
    return () => clearTimeout(t);
  }, []);
  return (
    <Page center map="keep">
      {slow ? (
        <div className="grid max-w-sm gap-3 text-center">
          <p className="font-semibold">{t.connecting.slowTitle}</p>
          <p className="text-sm text-muted-foreground">{t.connecting.slowBody}</p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            {t.common.tryAgain}
          </Button>
        </div>
      ) : (
        t.common.loading
      )}
    </Page>
  );
}
