import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/firebase";

export default function HouseAd() {
  async function share() {
    try {
      if (navigator.share)
        await navigator.share({ title: "Find your Audio Twin", url: "https://audiotwin.app" });
      else {
        await navigator.clipboard.writeText("https://audiotwin.app");
        toast.success("Link copied!");
      }
      track("share");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        toast.error("Couldn't share. Copy https://audiotwin.app to invite a friend.");
    }
  }
  return (
    <div className="flex min-h-40 flex-col items-start justify-center gap-4 rounded-xl border border-lime-400/25 bg-black p-5 text-white">
      <p className="text-lg font-semibold">Know someone hunting for their Audio Twin?</p>
      <Button
        type="button"
        onClick={() => void share()}
        className="min-h-11 bg-lime-300 text-black hover:bg-lime-200"
      >
        <Share2 aria-hidden="true" /> Share
      </Button>
      {import.meta.env.VITE_TIP_URL && (
        <a
          className="inline-flex min-h-11 items-center text-sm text-lime-300 underline underline-offset-4"
          href={import.meta.env.VITE_TIP_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Buy me a coffee ☕
        </a>
      )}
    </div>
  );
}
