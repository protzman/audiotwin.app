import { Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";

import { TIP_URL } from "@/lib/tip";

export default function TipLink({
  variant = "pill",
  className,
  placement,
  onClick,
}: {
  variant?: "pill" | "card" | "text";
  className?: string;
  /** Analytics label for where the link was shown; defaults to the variant. */
  placement?: string;
  onClick?: () => void;
}) {
  if (!TIP_URL) return null;
  const link = (children: React.ReactNode, cls: string) => (
    <a
      href={TIP_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        track("tip_click", { placement: placement ?? variant });
        onClick?.();
      }}
      className={cn(cls, className)}
    >
      {children}
    </a>
  );

  if (variant === "pill")
    return (
      // A thin green light travels clockwise around the border (see .glow-ring in index.css).
      <span className={cn("glow-ring rounded-full", className)}>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="relative h-8 rounded-full bg-background px-3 text-xs hover:bg-background hover:text-primary"
        >
          <a
            href={TIP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("tip_click", { placement: variant })}
          >
            <Coffee className="size-3.5" /> Tip
          </a>
        </Button>
      </span>
    );

  if (variant === "text") return link(<>Buy me a coffee ☕</>, "hover:text-foreground");

  return link(
    <>
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Coffee className="size-5" />
      </div>
      {/* data-nosnippet: keep this out of Google's result description. */}
      <div className="min-w-0" data-nosnippet>
        <p className="font-semibold">Enjoying AudioTwin?</p>
        <p className="text-sm text-muted-foreground">
          It's free and made by one person. A coffee keeps the servers on.
        </p>
      </div>
    </>,
    "flex items-center gap-4 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur transition-colors hover:border-primary/50",
  );
}
