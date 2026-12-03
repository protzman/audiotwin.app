import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shareSite } from "@/lib/share";
import { t } from "@/lib/i18n";

export default function HouseAd() {
  return (
    <div className="flex min-h-40 flex-col items-start justify-center gap-4 rounded-xl border border-lime-400/25 bg-black p-5 text-white">
      <p className="text-lg font-semibold">{t.share.houseAd}</p>
      <Button
        type="button"
        onClick={() => void shareSite()}
        className="min-h-11 bg-lime-300 text-black hover:bg-lime-200"
      >
        <Share2 aria-hidden="true" /> {t.share.houseAdButton}
      </Button>
      {import.meta.env.VITE_TIP_URL && (
        <a
          className="inline-flex min-h-11 items-center text-sm text-lime-300 underline underline-offset-4"
          href={import.meta.env.VITE_TIP_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.footer.coffee}
        </a>
      )}
    </div>
  );
}
