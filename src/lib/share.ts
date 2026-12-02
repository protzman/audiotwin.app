import { toast } from "sonner";
import { track } from "@/lib/analytics";

export const SITE_URL = "https://audiotwin.app";

/** Native share sheet on phones (Messages, etc.); copies the link elsewhere. */
export async function shareSite() {
  try {
    if (navigator.share)
      await navigator.share({ title: "AudioTwin — find your Spotify Audio Twin", url: SITE_URL });
    else {
      await navigator.clipboard.writeText(SITE_URL);
      toast.success("Link copied");
    }
    track("share");
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError"))
      toast.error(`Couldn't share. The link is ${SITE_URL}`);
  }
}
