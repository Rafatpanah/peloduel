# PeloDuel

Friendly(ish) Peloton competitions with your community.

## Running locally

Use Node.js 20.9 or later. Install dependencies with `npm ci` and start the app with `npm run dev`. Run `npm run lint`, `npm test`, and `npm run build` to check the project.

## Peloton sign-in

PeloDuel uses Peloton’s hosted sign-in and the OAuth authorization code flow with PKCE. Configure these server-side settings for your deployment.

| Variable | Value |
| --- | --- |
| `PELOTON_CLIENT_ID` | The Peloton OAuth client ID registered for this installation. |
| `PELOTON_REDIRECT_URI` | The exact registered callback URL, ending in `/api/auth/callback`. For local development, register `http://localhost:3000/api/auth/callback`. |
| `PELOTON_CLIENT_SECRET` | Required only for a confidential client using client-secret POST authentication. |
| `SECRET` | A random session-encryption secret shared by the app instances. Generate one with `openssl rand -hex 32`. |

The client needs access to the Peloton API audience `https://api.onepeloton.com/` and the `peloton-api.members:default` scope. Members enter their credentials on Peloton’s site. PeloDuel keeps the short-lived access token in an encrypted, HTTP-only session cookie. Public pages and local checks can run without OAuth registration.
