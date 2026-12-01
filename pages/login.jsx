import Head from "next/head";
import { css } from "@emotion/react";
import { oauthConfigured } from "../lib/oauth";
import { readCookie, SESSION } from "../lib/session";

export async function getServerSideProps({ req, res, query }) {
  res.setHeader("Cache-Control", "private, no-store");
  if (await readCookie(req, SESSION))
    return { redirect: { destination: "/app", permanent: false } };
  return {
    props: {
      configured: oauthConfigured(),
      tokenEnabled: Boolean(process.env.SECRET),
      failed: Boolean(query.error),
    },
  };
}

export default function Login({ configured, tokenEnabled, failed }) {
  return (
    <section
      css={css`
        text-align: center;
        padding: 48px 16px;
      `}
    >
      <Head>
        <title>Login | PeloDuel</title>
      </Head>
      <h1>Log in to PeloDuel</h1>
      <p>Use your Peloton account to view workouts and challenges.</p>
      {failed && (
        <p role="alert">Peloton sign-in did not finish. Please try again.</p>
      )}
      {configured ? (
        <form action="/api/auth/login" method="post">
          <button
            type="submit"
            css={css`
              padding: 10px 16px;
              border: 0;
              border-radius: 5px;
              background: #2e6bbb;
              color: white;
            `}
          >
            Continue with Peloton
          </button>
        </form>
      ) : !tokenEnabled && (
        <p role="status">
          Peloton sign-in has not been configured for this installation.
        </p>
      )}
      {tokenEnabled && (
        <form action="/connect" method="get">
          <button type="submit">Connect with an access token</button>
        </form>
      )}
    </section>
  );
}
