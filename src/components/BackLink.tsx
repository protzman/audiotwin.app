import { Link } from "react-router";
import { ChevronLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Top-left page label with a ‹ back arrow beside it (phones can also swipe back). */
export default function BackLink({
  to = "/me",
  label,
  className,
}: {
  to?: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("mt-6 flex items-center gap-1", className)}>
      <Link
        to={to}
        aria-label={t.taste.back}
        className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "-ml-2")}
      >
        <ChevronLeft />
      </Link>
      <p className="font-mono text-sm font-semibold text-primary">{label}</p>
    </div>
  );
}
