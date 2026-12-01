import Head from "next/head";
import { useRef, useState } from "react";
import { css } from "@emotion/react";
import { readCookie, SESSION } from "../lib/session";

export async function getServerSideProps({ req, res }) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!process.env.SECRET) {
    return { redirect: { destination: "/login", permanent: false } };
  }
  if (await readCookie(req, SESSION)) {
    return { redirect: { destination: "/app", permanent: false } };
  }
  // Next.js embeds a bootstrap script. Allow it and restrict external scripts to this origin.
  const scripts =
    "'self' 'unsafe-inline'" +
    (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src " + scripts,
      "style-src 'self' 'unsafe-inline'",
      "connect-src 'self'",
      "img-src 'self' data:",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join("; "),
  );
  res.setHeader("Referrer-Policy", "no-referrer");
  return { props: {} };
}

export default function Connect() {
  const input = useRef(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const accessToken = input.current.value.trim();
    input.current.value = "";
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken }),
      });
      if (response.ok) {
        window.location.replace(new URL("/app", window.location.origin));
        return;
      }
      const result = await response.json();
      setError(result.message ?? "Could not connect your account.");
    } catch {
      setError("Could not connect your account. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      css={css`
        max-width: 32rem;
        margin: 0 auto;
        padding: 32px 16px;
      `}
    >
      <Head>
        <title>Connect Peloton | PeloDuel</title>
      </Head>
      <h1>Connect Peloton</h1>
      <p>
        Sign in to Peloton and paste an access token from your own session.
        When your PeloDuel session expires, connect again with a fresh token.
      </p>
      <p>
        <a href="https://members.onepeloton.com/login" target="_blank" rel="noreferrer">
          Open Peloton sign-in
        </a>
      </p>
      <details>
        <summary>Where to find your access token</summary>
        <p>
          While signed into your own Peloton account, open your browser’s
          developer tools and reload your workout history. In the Network
          tab, select a request to <code>api.onepeloton.com</code>. In
          Request Headers, copy the value after <code>Bearer</code> in
          the Authorization header.
        </p>
      </details>
      <form onSubmit={submit} autoComplete="off">
        <label htmlFor="peloton-token">Peloton access token</label>
        <input
          id="peloton-token"
          ref={input}
          type="password"
          required
          maxLength={2700}
          autoComplete="off"
          spellCheck={false}
          disabled={pending}
          css={css`
            display: block;
            width: 100%;
            margin: 8px 0 12px;
            padding: 8px;
          `}
        />
        <button type="submit" disabled={pending}>
          {pending ? "Connecting…" : "Connect account"}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}
