import { openConsentSettings } from "@/lib/consent";
import { locale, t } from "@/lib/i18n";

const sections = [
  ["controller", "Who we are"],
  ["collection", "What we collect"],
  ["excluded", "What we don't collect"],
  ["purposes", "Purposes and legal bases"],
  ["processors", "Who processes it"],
  ["transfers", "International transfers"],
  ["retention", "Retention"],
  ["rights", "Your rights"],
  ["children", "Children"],
  ["automation", "Automated decisions"],
  ["security", "Security"],
  ["changes", "Changes"],
];

export default function Privacy() {
  return (
    <main
      lang="en"
      className="mx-auto max-w-2xl space-y-5 px-5 py-12 text-base leading-7 text-foreground [&_h2]:mt-10 [&_h2]:scroll-mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_a]:text-lime-400 [&_a]:underline [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6"
    >
      <h1 className="text-3xl font-bold tracking-tight">Privacy notice</h1>
      {t.legal.englishOnly && (
        <p lang={locale} className="rounded-xl border border-border bg-card/70 p-3 text-sm">
          {t.legal.englishOnly}
        </p>
      )}
      <p className="text-sm text-muted-foreground">Dated 4 December 2026</p>
      <p>
        AudioTwin pairs people whose Spotify Wrapped 2026 Audio Twin slides mirror each other and
        lets them chat. This notice explains how we handle personal data under the GDPR, UK GDPR,
        and applicable California privacy law. AudioTwin is an independent project and is not
        affiliated with, endorsed by, or sponsored by Spotify.
      </p>
      <nav
        aria-label="Privacy notice contents"
        className="rounded-xl border border-border bg-muted/30 p-4 text-sm"
      >
        <p className="mb-2 font-semibold">On this page</p>
        <ol className="grid gap-2 sm:grid-cols-2">
          {sections.map(([id, title]) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
        </ol>
      </nav>
      <h2 id="controller">Who we are</h2>
      <p>
        The data controller is AudioTwin (audiotwin.app), operated by [OPERATOR NAME]. Contact us at{" "}
        <a href="mailto:privacy@audiotwin.app">privacy@audiotwin.app</a> about your personal data or
        this notice.
      </p>
      <h2 id="collection">What we collect</h2>
      <ul>
        <li>
          Your account's user record contains a pair id, your own city and your twin's city (name,
          country code, rounded latitude and longitude), an optional display name and whether you
          choose to reveal it, and timestamps. Cards created before December 4, 2026 may also hold
          one-way hashes of ages (see below); these are deleted when you re-upload your slides.
        </li>
        <li>
          Your twin profile, for cards added or re-uploaded from December 4, 2026: the two artists,
          listening-age decade, top genre, your age, star sign and city, and your twin's age, star
          sign and city, as you confirm them from your Audio Twin slides, plus your user id and
          timestamps. Only our matching server reads it, to find your twin (it tolerates a small
          artist typo, an age off by one year, and cities within about 100 km). Your twin and other
          users never see it, and nobody can browse it. You can replace it by re-uploading, and
          &ldquo;Start over&rdquo; and &ldquo;Delete my data&rdquo; remove it.
        </li>
        <li>
          A pair record contains the two user ids, both cities, shared Wrapped facts (two artist
          names, a listening-age decade such as “20s”, and top genre), match status, and timestamps.
        </li>
        <li>
          Chat records contain the sender's user id, message text, and time. Messages are visible
          only to the two twins, subject to the reported-chat review described below.
        </li>
        <li>
          If you answer the matching poll, we store your user id, the options you chose, the
          optional idea you type (up to 200 characters), your app language, and the time.
          &ldquo;Delete my data&rdquo; removes it.
        </li>
        <li>
          If you add a taste profile, we store your user id, the five top artists and five top songs
          you enter (from your Wrapped Top artists and Top songs slides), whether you want a
          one-on-one match, groups, or both, and the time. It is used only to find people with
          similar taste. Nobody can browse it; the people you are matched with see only the chat,
          not your profile. Screenshots are read on your device and never uploaded. You can remove
          the profile at any time, and &ldquo;Delete my data&rdquo; removes it.
        </li>
        <li>
          When our server matches taste profiles, it creates a match record with the members&apos;
          user ids, a random anonymous name for each member (like &ldquo;Vinyl Fox&rdquo;), and a
          few artists they share. Members see only those names, the shared artists, and the messages
          in the chat, never each other&apos;s full profile. To score matches we keep counts of how
          many profiles list each artist and song, without saying whose they are. When you leave a
          chat, your messages stay for the others and you can no longer read it; a chat is deleted
          once it ends, unless someone reported it. Removing or changing your profile, or deleting
          your data, takes you out of all your matches and deletes every message you sent in them,
          including chats you had already left. So that leaving or blocking someone still holds if
          either of you deletes their data and signs up again, we keep a one-way hash of each
          sign-in account (not the account itself) with the hashes of the people it left or blocked,
          and nothing else, until the season&apos;s data is deleted.
        </li>
        <li>
          If we send you a one-way message in the app (for example, about your report), we store it
          with your user id until it expires, usually within a few weeks, or until you delete your
          data. We can see whether you've opened it.
        </li>
        <li>
          Reports contain your user id, the pair or match id, the anonymous name of the group member
          you report if you pick one, and the free-text reason you submit. Please avoid including
          unnecessary sensitive information.
        </li>
        <li>
          Firebase Authentication holds your Google sign-in identity, including your Google account
          email, name, and photo. Our Firestore database does not store that Google identity
          information.
        </li>
        <li>
          With your permission, Google Analytics 4 and Google AdSense use analytics or advertising
          cookies and related identifiers, device information, and usage information. Your cookie
          choice and its timestamp are saved locally on your device.
        </li>
        <li>
          Google processes server and security logs, which may include IP addresses, browser
          information, request details, and timestamps, when providing hosting and other
          infrastructure.
        </li>
      </ul>
      <h2 id="excluded">What we don't collect</h2>
      <p>
        Screenshots never leave your device: OCR runs on your device and the image files are never
        uploaded. We do not access your Spotify account or ask for Spotify credentials. For cards
        created before December 4, 2026 that have not been re-uploaded, ages and star signs were
        only used to compute one-way hashes on your device and are not stored as values; we do not
        try to reverse those hashes.
      </p>
      <h2 id="purposes">Purposes and legal bases</h2>
      <ul>
        <li>
          Providing sign-in, matching, and chat is necessary to perform our contract with you:
          Article 6(1)(b) GDPR.
        </li>
        <li>
          Safety and abuse prevention, including enforcing one card per account, handling reports,
          and reviewing reported chats, rely on our legitimate interests in protecting users and the
          service: Article 6(1)(f). We consider your rights and limit access to what is needed.
        </li>
        <li>
          Analytics and advertising rely on your consent: Article 6(1)(a). You can refuse either
          purpose and still use the app, or withdraw consent at any time through{" "}
          <button
            type="button"
            onClick={openConsentSettings}
            className="min-h-11 cursor-pointer text-lime-400 underline"
          >
            Cookie settings
          </button>
          . Withdrawal does not affect the lawfulness of earlier processing.
        </li>
      </ul>
      <h2 id="processors">Who processes it</h2>
      <p>
        Google Ireland Ltd and Google LLC provide Firebase Authentication, Firestore, Firebase
        Hosting, Google Analytics, and Google AdSense. Google processes data to provide these
        services and, where applicable, for purposes explained in its own privacy information.
      </p>
      <p>
        jsDelivr serves the OCR software and supporting files from its CDN. Downloading these files
        exposes your IP address and request information to the CDN; it does not receive your
        screenshots. Buy Me a Coffee receives information only if you click through to its service,
        where its own privacy terms apply.
      </p>
      <p>
        Your twin can see shared matching facts, cities, chat messages, and your optional display
        name when you reveal it. We do not publish private chats. We may review chats that are
        reported to investigate abuse. We may also disclose information when legally required or
        necessary to protect users and legal rights.
      </p>
      <h2 id="transfers">International transfers</h2>
      <p>
        Firestore data is stored in Google Cloud region nam5 in the United States. Other service
        providers may also process data internationally. For transfers from the EEA or UK, Google
        relies on the EU–US Data Privacy Framework where applicable, including the UK extension, and
        Standard Contractual Clauses with applicable UK safeguards. You can email us for information
        about the safeguards applying to your data.
      </p>
      <h2 id="retention">Retention</h2>
      <p>
        Cards, pairs, taste profiles, and messages are deleted when you use “Delete my data”. All
        remaining seasonal account and matching data is deleted by 31 March 2027, when the Wrapped
        season ends. Reports are an exception: we keep them for up to 12 months to investigate abuse
        and protect users, then delete them. Google's infrastructure logs and consented analytics or
        advertising records follow the applicable service retention settings and provider policies;
        contact us about deletion requests for those records.
      </p>
      <h2 id="rights">Your rights</h2>
      <p>
        You can request access, rectification, erasure, restriction, and portability of your
        personal data, and object to processing based on legitimate interests. Use the in-app
        “Delete my data” button for erasure or email{" "}
        <a href="mailto:privacy@audiotwin.app">privacy@audiotwin.app</a> for any request. A locked
        card does not remove your privacy rights. We may verify account ownership before responding.
        You can withdraw cookie consent through Cookie settings above and complain to your local
        supervisory authority, including the UK Information Commissioner's Office.
      </p>
      <p>
        California residents may also request to know, access, correct, or delete personal
        information, subject to applicable exceptions, and exercise applicable rights to opt out of
        sale or sharing for cross-context behavioral advertising. We do not sell personal
        information for money. Consented advertising may count as “sharing” under California law;
        reject Ads in Cookie settings to opt out. We do not discriminate against you for exercising
        privacy rights. You or an authorized agent can email us to make a request.
      </p>
      <h2 id="children">Children</h2>
      <p>
        AudioTwin is not for anyone under 13, or under 16 in the EEA or UK. We delete such accounts
        and their personal data when we learn of them. Contact us if you believe a child below these
        ages has used the service.
      </p>
      <h2 id="automation">Automated decisions</h2>
      <p>
        Matching is automatic: our server compares the facts in twin profiles (and, for older cards,
        checks them against their one-way hashes) together with city proximity. It has no legal or
        similarly significant effect. A match is not guaranteed.
      </p>
      <h2 id="security">Security</h2>
      <p>
        We use Google authentication, access controls, and encrypted connections to protect personal
        data. Chat access is limited to the twins, with reported-chat review for safety. No service
        can guarantee absolute security. Contact us if you suspect unauthorized access.
      </p>
      <h2 id="changes">Changes</h2>
      <p>
        We may update this notice as the service changes. We will publish the updated date here and
        bring material changes to your attention in the app where appropriate. New consent will be
        requested where required.
      </p>
    </main>
  );
}
