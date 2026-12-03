import Page from "@/components/Page";
import { t } from "@/lib/i18n";

export default function Faq() {
  return (
    <Page>
      <div className="mt-6 [&_a]:text-lime-400 [&_a]:underline">
        <h1 className="text-3xl font-black">{t.faq.title}</h1>
        <p className="mt-2 text-muted-foreground">{t.faq.subtitle}</p>
        <div className="mt-6 grid gap-3">
          {t.faq.items.map(({ q, a }) => (
            <details
              key={q}
              className="group rounded-2xl border border-border bg-card/80 p-4 backdrop-blur"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                {q}
                <span
                  aria-hidden="true"
                  className="text-lime-400 transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div data-answer className="mt-3 text-sm leading-6 text-muted-foreground">
                {a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </Page>
  );
}
