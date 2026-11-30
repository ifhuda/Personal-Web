import { useState } from "react";
import { Lock } from "lucide-react";
import { Github } from "../../site/components/BrandIcons.jsx";
import { useAdmin } from "../store.jsx";
import { Button } from "../ui.jsx";

const OAUTH_ERRORS = {
  not_allowed: "That GitHub account is not allowed to manage this site.",
  state: "The sign-in link expired. Start again.",
  exchange: "GitHub didn't confirm the sign-in. Start again.",
  rate_limited: "Too many sign-in attempts. Wait 15 minutes.",
  not_configured: "GitHub sign-in is not set up on this deployment.",
};

export default function Login() {
  const { login, methods } = useAdmin();
  const params = new URLSearchParams(window.location.search);
  const [error, setError] = useState(OAUTH_ERRORS[params.get("error")] || "");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await login(String(fd.get("username")), String(fd.get("password")));
      window.history.replaceState(null, "", "/admin");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <Lock size={22} className="text-signal" aria-hidden="true" />
        <h1 className="type-heading mt-4 text-2xl">Sign in to manage your portfolio</h1>
        <p className="mt-2 text-sm text-fog">Changes you save here are committed to GitHub and published by Vercel.</p>

        {error && (
          <p role="alert" className="mt-6 rounded border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-sm">
            {error}
          </p>
        )}

        {methods.password && (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="username" className="mb-1.5 block text-sm font-medium">
                Username
              </label>
              <input id="username" name="username" autoComplete="username" required className="w-full rounded border border-line bg-abyss px-3 py-2.5 text-sm focus:border-signal focus:outline-hidden" />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                Password
              </label>
              <input id="password" name="password" type="password" autoComplete="current-password" required className="w-full rounded border border-line bg-abyss px-3 py-2.5 text-sm focus:border-signal focus:outline-hidden" />
            </div>
            <Button type="submit" variant="primary" loading={busy} className="w-full">
              Sign in
            </Button>
          </form>
        )}

        {methods.github && (
          <>
            {methods.password && <p className="my-5 text-center text-xs text-fog">or</p>}
            <a href="/api/auth/github" className="flex w-full items-center justify-center gap-2 rounded border border-line px-3.5 py-2.5 text-sm font-medium hover:border-fog">
              <Github size={16} aria-hidden="true" /> Sign in with GitHub
            </a>
          </>
        )}

        {!methods.password && !methods.github && (
          <p className="mt-6 text-sm text-fog">
            No sign-in method is configured. Set ADMIN_USERNAME and ADMIN_PASSWORD_HASH (or the GitHub OAuth variables) in Vercel, then redeploy.
          </p>
        )}
        <a href="/" className="mt-10 inline-block text-sm text-fog hover:text-mist">
          Back to the website
        </a>
      </div>
    </main>
  );
}
