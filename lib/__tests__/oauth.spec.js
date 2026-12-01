import { createHash, randomBytes } from "node:crypto";
import { startLogin, finishLogin } from "../oauth";
import { OAUTH, SESSION, readCookie } from "../session";
import modifyJWT from "../../pages/api/auth/modifyJWT";

function response() {
  return {
    setHeader: jest.fn(),
    redirect: jest.fn(),
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
}
const value = (cookie) => cookie.split(";")[0].split("=")[1];
const originalFetch = global.fetch;
const previous = { ...process.env };
beforeEach(() => {
  process.env.SECRET = randomBytes(32).toString("hex");
  process.env.PELOTON_CLIENT_ID = "test-client";
  process.env.PELOTON_REDIRECT_URI = "http://localhost:3000/api/auth/callback";
});
afterEach(() => {
  global.fetch = originalFetch;
  for (const key of ["SECRET", "PELOTON_CLIENT_ID", "PELOTON_REDIRECT_URI"]) {
    if (previous[key] === undefined) delete process.env[key];
    else process.env[key] = previous[key];
  }
});

test("checks OAuth state before exchange and confines the bearer token to the encrypted session", async () => {
  const start = response();
  await startLogin({ method: "POST" }, start);
  const url = new URL(start.redirect.mock.calls[0][1]);
  expect(url.origin).toBe("https://auth.onepeloton.com");
  const transient = start.setHeader.mock.calls.find(
    ([name]) => name === "Set-Cookie",
  )[1];
  const req = {
    method: "GET",
    cookies: { [OAUTH]: value(transient) },
    query: { state: "wrong", code: "test-code" },
  };
  const { verifier } = await readCookie(req, OAUTH);
  expect(url.searchParams.get("code_challenge")).toBe(
    createHash("sha256").update(verifier).digest("base64url"),
  );
  global.fetch = jest.fn();
  const rejected = response();
  await finishLogin(req, rejected);
  expect(global.fetch).not.toHaveBeenCalled();
  expect(rejected.redirect).toHaveBeenCalledWith(
    303,
    "/login?error=authorization",
  );

  req.query.state = url.searchParams.get("state");
  global.fetch
    .mockResolvedValueOnce(
      Response.json({
        token_type: "Bearer",
        access_token: "test-bearer",
        expires_in: 3600,
      }),
    )
    .mockResolvedValueOnce(Response.json({ id: "signed-in-member" }));
  const complete = response();
  await finishLogin(req, complete);
  expect(complete.redirect).toHaveBeenCalledWith(303, "/app");
  const issued = complete.setHeader.mock.calls.at(-1)[1][1];
  expect(issued).toContain("HttpOnly");
  expect(issued).not.toContain("test-bearer");
  const cookies = { [SESSION]: value(issued) };
  const session = await readCookie({ cookies }, SESSION);
  expect(session.user_id).toBe("signed-in-member");
  expect(
    await readCookie({ cookies: { [OAUTH]: value(issued) } }, OAUTH),
  ).toBeNull();

  const updated = response();
  await modifyJWT(
    {
      method: "POST",
      cookies,
      body: { dbFound: true, user_id: "other", session_id: "untrusted" },
    },
    updated,
  );
  const newCookie = updated.setHeader.mock.calls.at(-1)[1];
  const renewed = await readCookie(
    { cookies: { [SESSION]: value(newCookie) } },
    SESSION,
  );
  expect(renewed).toMatchObject({
    user_id: session.user_id,
    accessToken: session.accessToken,
    dbFound: true,
  });
  expect(renewed.exp).toBeLessThanOrEqual(session.exp);
});
