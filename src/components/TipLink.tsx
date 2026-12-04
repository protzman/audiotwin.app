import { Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";

import { TIP_URL } from "@/lib/tip";
import { t } from "@/lib/i18n";

export default function TipLink({
  variant = "pill",
  className,
  placement,
  onClick,
}: {
  variant?: "pill" | "card";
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
          variant="ghost"
          size="sm"
          // 25px inside the 1.5px glow ring = 28px, like the globe and avatar buttons.
          className="relative h-[25px] gap-1 rounded-full bg-background px-2.5 text-xs hover:bg-background hover:text-primary"
          nativeButton={false}
          render={
            <a
              href={TIP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("tip_click", { placement: variant })}
            />
          }
        >
          <Coffee className="size-3" /> {t.header.tip}
        </Button>
      </span>
    );

  return link(
    <>
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Coffee className="size-5" />
      </div>
      {/* data-nosnippet: keep this out of Google's result description. */}
      <div className="min-w-0" data-nosnippet>
        <p className="font-semibold">{t.tip.title}</p>
        <p className="text-sm text-muted-foreground">{t.tip.body}</p>
      </div>
    </>,
    "flex items-center gap-4 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur transition-colors hover:border-primary/50",
  );
}
