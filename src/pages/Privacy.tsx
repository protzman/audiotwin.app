export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-12 text-base leading-7 text-foreground [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_a]:text-lime-400 [&_a]:underline">
      <h1 className="text-3xl font-bold tracking-tight">Privacy policy</h1>
      <p className="text-sm text-muted-foreground">December 2, 2026</p>
      <p>
        AudioTwin helps you find the person whose Spotify Wrapped Audio Twin slide mirrors yours.
      </p>
      <h2>Sign-in and your card</h2>
      <p>
        You sign in through Google or Apple. For sign-in, we store only an internal user id in our
        database; we do not store your email address or profile photo there. Your sign-in provider
        and Firebase Authentication process account information to authenticate you.
      </p>
      <p>
        Your card contains two artists, a listening decade, a top genre, your city and your twin's
        city, and optionally your star sign, Spotify join year, and display name. Cities include
        their GeoNames id, name, country code, latitude, and longitude. We store the submitted card
        information needed for matching and your profile, along with match status and timestamps.
        Submitted card fields are permanent and cannot be edited after submission. You can request
        data deletion using the contact below.
      </p>
      <h2>Screenshots stay on your device</h2>
      <p>
        Screenshots are read on-device and never uploaded. The card fields you review and submit are
        sent to our database.
      </p>
      <h2>Chat</h2>
      <p>
        Chat messages are stored in Google Firebase and are visible only to the two twins in that
        chat. We also store the sender's internal user id and message timestamps. Please avoid
        sharing sensitive personal information in chat.
      </p>
      <h2>Analytics, advertising, and consent</h2>
      <p>
        Google Analytics and Google AdSense use cookies subject to consent. Where consent is
        required, advertising storage, advertising user data, ad personalization, and analytics
        storage default to denied. Google's consent management platform collects and updates your
        choices. Google processes analytics and advertising data under its own privacy policies.
      </p>
      <h2>Deletion and contact</h2>
      <p>
        Send data deletion requests or privacy questions to{" "}
        <a href="mailto:hello@audiotwin.app">hello@audiotwin.app</a>. We may need to verify account
        ownership before acting on a request. Card permanence describes the app's editing rules; it
        does not prevent you from requesting deletion.
      </p>
      <h2>City data</h2>
      <p>
        City data © GeoNames (<a href="https://www.geonames.org/">geonames.org</a>),{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Coordinates are
        rounded for the city picker.
      </p>
    </main>
  );
}
