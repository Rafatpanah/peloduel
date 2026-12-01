import { randomBytes } from "node:crypto";
import importToken from "../../pages/api/auth/token";
import { readCookie, SESSION } from "../session";

const originalFetch = global.fetch;
const originalSecret = process.env.SECRET;

beforeEach(() => {
  process.env.SECRET = randomBytes(32).toString("hex");
  global.fetch = jest.fn();
});

afterEach(() => {
  global.fetch = originalFetch;
  if (originalSecret === undefined) delete process.env.SECRET;
  else process.env.SECRET = originalSecret;
});

function testToken(exp) {
  return ["eyJhbGciOiJIUzI1NiJ9", Buffer.from(JSON.stringify({ exp })).toString("base64url"), "fake"].join(".");
}

async function submit(accessToken, site = "same-origin") {
  const request = {
    method: "POST",
    headers: { "content-type": "application/json", "sec-fetch-site": site },
    body: { accessToken },
  };
  const response = {
    setHeader: jest.fn(),
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
    end: jest.fn(),
  };
  await importToken(request, response);
  return response;
}

test("uses the verified Peloton identity and caps the encrypted session at token expiry", async () => {
  const exp = Math.floor(Date.now() / 1000) + 300;
  const token = testToken(exp);
  global.fetch.mockResolvedValue(Response.json({ id: "member-id" }));
  const response = await submit(token);
  expect(response.status).toHaveBeenCalledWith(204);
  expect(global.fetch).toHaveBeenCalledWith("https://api.onepeloton.com/api/me",
    expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer " + token }) }));
  const cookie = response.setHeader.mock.calls.find(([name]) => name === "Set-Cookie")[1];
  expect(cookie).toContain("HttpOnly");
  expect(cookie).not.toContain(token);
  const session = await readCookie({ cookies: { [SESSION]: cookie.split(";")[0].split("=")[1] } }, SESSION);
  expect(session).toMatchObject({ user_id: "member-id", exp, accessToken: token });
});

test("rejects cross-site and expired submissions before contacting Peloton", async () => {
  expect((await submit(testToken(1))).status).toHaveBeenCalledWith(400);
  expect((await submit(testToken(1), "cross-site")).status).toHaveBeenCalledWith(403);
  expect(global.fetch).not.toHaveBeenCalled();
});

test("issues no session if Peloton rejects a token", async () => {
  global.fetch.mockResolvedValue(new Response(null, { status: 401 }));
  const response = await submit(testToken(Math.floor(Date.now() / 1000) + 300));
  expect(response.status).toHaveBeenCalledWith(401);
  expect(response.setHeader).not.toHaveBeenCalledWith("Set-Cookie", expect.anything());
});
