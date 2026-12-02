import { Coffee } from "lucide-react";
import { track } from "@/lib/firebase";
import { cn } from "@/lib/utils";

/** Buy Me a Coffee (or any tip page) from VITE_TIP_URL. Hidden in production when unset. */
const TIP_URL =
  import.meta.env.VITE_TIP_URL || (import.meta.env.DEV ? "https://buymeacoffee.com/" : "");

export default function TipLink({
  variant = "pill",
  className,
}: {
  variant?: "pill" | "card";
  className?: string;
}) {
  if (!TIP_URL) return null;
  const link = (children: React.ReactNode, cls: string) => (
    <a
      href={TIP_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("tip_click", { placement: variant })}
      className={cn(cls, className)}
    >
      {children}
    </a>
  );

  if (variant === "pill")
    return link(
      <>
        <Coffee className="size-3.5" /> Tip
      </>,
      "inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 text-xs font-medium backdrop-blur transition-colors hover:border-primary/60 hover:text-primary",
    );

  return link(
    <>
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-300/15 text-amber-300">
        <Coffee className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="font-semibold">Enjoying AudioTwin?</p>
        <p className="text-sm text-muted-foreground">
          It's free and made by one person. A coffee keeps the servers on. ☕
        </p>
      </div>
    </>,
    "flex items-center gap-4 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur transition-colors hover:border-amber-300/50",
  );
}
