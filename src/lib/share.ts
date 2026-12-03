import { toast } from "sonner";
import { track } from "@/lib/analytics";
import { t } from "@/lib/i18n";

export const SITE_URL = "https://audiotwin.app";

/** Native share sheet on phones (Messages, etc.); copies the link elsewhere. */
export async function shareSite() {
  try {
    if (navigator.share) await navigator.share({ title: t.share.siteTitle, url: SITE_URL });
    else {
      await navigator.clipboard.writeText(SITE_URL);
      toast.success(t.share.linkCopied);
    }
    track("share");
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError"))
      toast.error(t.share.siteShareFailed(SITE_URL));
  }
}
