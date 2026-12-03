import { locale, t } from "@/lib/i18n";
export default function Terms() {
  return (
    <main
      lang="en"
      className="mx-auto max-w-2xl space-y-5 px-5 py-12 text-base leading-7 text-foreground [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_a]:text-lime-400 [&_a]:underline"
    >
      <h1 className="text-3xl font-bold tracking-tight">Terms of use</h1>
      {t.legal.englishOnly && (
        <p lang={locale} className="rounded-xl border border-border bg-card/70 p-3 text-sm">
          {t.legal.englishOnly}
        </p>
      )}
      <p className="text-sm text-muted-foreground">Dated 2 December 2026</p>
      <p>
        By using AudioTwin (audiotwin.app), you agree to these terms. AudioTwin helps people find
        their Spotify Wrapped Audio Twin and chat.
      </p>
      <h2>Eligibility</h2>
      <p>
        You must be at least 13 years old, or at least 16 in the EEA or UK, and meet any higher
        minimum age required where you live. You confirm your eligibility when you lock in a card.
      </p>
      <h2>Your account and card</h2>
      <p>
        Use only one card per person. Be truthful and submit your own Wrapped information. Check
        your card before locking it in: card fields cannot be edited in the app after submission.
        Matching depends on the information supplied and another twin being available; a match is
        not guaranteed. You can use “Delete my data” or contact us about your privacy rights.
      </p>
      <h2>Conduct and private chats</h2>
      <p>
        No harassment, threats, hate speech, impersonation, spam, or illegal content. Respect other
        people's privacy. You are responsible for your submissions and messages. We may block users,
        restrict access, or remove content for abuse or violations of these terms.
      </p>
      <p>
        Chats are private between twins, but we may review reported chats to investigate abuse and
        protect users. Please report harmful content and avoid sharing sensitive information with
        someone you do not know.
      </p>
      <h2>Independent service</h2>
      <p>
        AudioTwin is not affiliated with or endorsed by Spotify. Spotify and Wrapped are trademarks
        of Spotify AB.
      </p>
      <h2>Free service and liability</h2>
      <p>
        AudioTwin is free and provided “as-is” and “as available”. We do not guarantee availability,
        accuracy, successful matches, or uninterrupted service. To the extent the law allows, we
        exclude warranties and limit our liability for losses arising from use of the service.
        Nothing in these terms excludes or limits liability or consumer rights that cannot legally
        be excluded or limited.
      </p>
      <h2>Service duration and changes</h2>
      <p>
        We may change these terms or the service, and may end the service after the Wrapped season.
        We will publish updated terms here and give notice of material changes where appropriate.
        Personal data is handled as described in our <a href="/privacy">privacy notice</a>.
      </p>
      <h2>City data</h2>
      <p>
        City data © <a href="https://www.geonames.org/">GeoNames</a>, licensed under{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. City coordinates are
        rounded.
      </p>
      <h2>Contact</h2>
      <p>
        Contact <a href="mailto:privacy@audiotwin.app">privacy@audiotwin.app</a> about these terms
        or the service.
      </p>
    </main>
  );
}
