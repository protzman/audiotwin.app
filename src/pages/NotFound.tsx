import { Link } from "react-router";
import Page from "@/components/Page";
import { buttonVariants } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function NotFound({ message = t.notFound.message }: { message?: string }) {
  return (
    <Page center>
      <p className="font-mono text-6xl font-black text-primary">404</p>
      <p className="mt-3 text-muted-foreground">{message}</p>
      <Link to="/" className={cn(buttonVariants({ variant: "outline" }), "mt-6 rounded-full")}>
        {t.notFound.home}
      </Link>
    </Page>
  );
}
