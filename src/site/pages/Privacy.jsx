export default function Privacy() {
  return (
    <div className="page py-24">
      <p className="text-sm text-fog">Privacy</p>
      <h1 className="type-display mt-3 text-[clamp(2.2rem,5vw,3.6rem)]">Privacy policy</h1>
      <div className="mt-8 flex max-w-prose flex-col gap-4 text-fog">
        <p>
          This is a static, prerendered portfolio site. It exists to present my work — there are no
          visitor accounts, no sign-ups, and nothing here asks you for personal data.
        </p>
        <p>
          <strong>No tracking.</strong> The site sets no tracking cookies and loads no third-party
          analytics, advertising or social scripts. Its Content-Security-Policy restricts scripts
          and connections to this site&apos;s own origin, so your visit is not shared with ad or
          analytics networks.
        </p>
        <p>
          <strong>Stored locally only.</strong> Your theme preference (light or dark) is kept in
          your own browser&apos;s storage and never leaves your device. Clearing site data in your
          browser removes it.
        </p>
        <p>
          <strong>Hosting.</strong> The site is served by Vercel, which — like any hosting
          provider — may keep standard access logs (IP address, user agent, requested URL) for
          infrastructure operation and abuse prevention.
        </p>
        <p>
          <strong>Admin area.</strong> The content management area under /admin is private, used
          only by me to update this site, and is excluded from search engines.
        </p>
        <p>
          Questions about this policy are welcome by email — the address is in the contact section
          of the home page.
        </p>
      </div>
    </div>
  );
}
