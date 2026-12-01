import { createPelotonClient } from "../peloton";

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

test("finds a past date range across pages, including its first timestamp", async () => {
  const pages = [
    [50, 45],
    [40, 30],
    [20, 10],
  ];
  global.fetch = jest.fn(async (url, options) => {
    const page = Number(new URL(url).searchParams.get("page"));
    expect(options.headers.Authorization).toBe("Bearer test-token");
    expect(options.cache).toBe("no-store");
    return Response.json({
      page_count: 3,
      data: pages[page].map((created_at) => ({
        id: String(created_at),
        created_at,
      })),
    });
  });
  const result = await createPelotonClient("test-token").workouts(
    "member",
    20,
    45,
  );
  expect(result.map((w) => w.created_at)).toEqual([40, 30, 20]);
  expect(result[0].ride).toBeNull();
  expect(global.fetch).toHaveBeenCalledTimes(3);
});

test("keeps expired sessions distinct from unavailable optional data", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 403 }))
    .mockResolvedValueOnce(new Response(null, { status: 401 }));
  const api = createPelotonClient("test-token");
  expect(await api.rideFriends("class")).toEqual({ count: 0, data: [] });
  await expect(api.rideFriends("class")).rejects.toMatchObject({ status: 401 });
});
