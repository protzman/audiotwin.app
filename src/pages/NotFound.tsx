import { Link } from "react-router";
import Page from "@/components/Page";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export default function NotFound({ message = t.notFound.message }: { message?: string }) {
  return (
    <Page center>
      <p className="font-mono text-6xl font-black text-primary">404</p>
      <p className="mt-3 text-muted-foreground">{message}</p>
      <Button asChild variant="outline" className="mt-6 rounded-full">
        <Link to="/">{t.notFound.home}</Link>
      </Button>
    </Page>
  );
}
