const origin = "https://api.onepeloton.com";

export class PelotonError extends Error {
  constructor(status) {
    super(
      status === 429
        ? "Peloton is receiving too many requests. Please try again shortly."
        : "PeloDuel could not load this data from Peloton. Please try again."
    );
    this.status = status;
  }
}

// Keep chart series aligned with their users while limiting concurrent Peloton requests.
export async function mapConcurrent(items, visit) {
  const result = new Array(items.length);
  let next = 0;
  let stopped = false;
  async function worker() {
    while (!stopped && next < items.length) {
      const index = next++;
      try {
        result[index] = await visit(items[index], index);
      } catch (error) {
        stopped = true;
        throw error;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(items.length, 6) }, worker));
  return result;
}

export function validId(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]+$/.test(id);
}

export function createPelotonClient(accessToken) {
  async function get(path) {
    try {
      const response = await fetch(origin + path, {
        headers: {
          Authorization: "Bearer " + accessToken,
          "peloton-platform": "web",
        },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new PelotonError(response.status);
      const data = await response.json();
      if (!data || typeof data !== "object") throw new PelotonError(502);
      return data;
    } catch (error) {
      throw error instanceof PelotonError ? error : new PelotonError(502);
    }
  }

  async function optional(read, fallback) {
    try {
      return await read();
    } catch (error) {
      if (error.status === 403 || error.status === 404) return fallback;
      throw error;
    }
  }

  const userPath = (id) => "/api/user/" + encodeURIComponent(id);
  const workoutPath = (id) => "/api/workout/" + encodeURIComponent(id);
  async function list(path, query, start, end) {
    const results = [];
    const limit = 100;
    for (let page = 0; ; page++) {
      const params = new URLSearchParams({
        ...query,
        limit: String(limit),
        page: String(page),
      });
      const { data, page_count } = await get(path + "?" + params);
      if (!Array.isArray(data)) throw new PelotonError(502);
      for (const row of data) {
        if (start == null || (row.created_at >= start && row.created_at < end))
          results.push(row);
      }
      if (
        !data.length ||
        (start != null && data.at(-1).created_at < start) ||
        (Number.isInteger(page_count)
          ? page + 1 >= page_count
          : data.length < limit)
      )
        break;
    }
    return results;
  }

  async function user(id) {
    const data = await get(userPath(id));
    if (!data.id || !data.username) throw new PelotonError(502);
    return {
      id: data.id,
      username: data.username,
      image_url: data.image_url || null,
      weight: data.weight || 0,
      weight_unit: data.weight_unit || null,
    };
  }

  async function users(id) {
    const following = await list(userPath(id) + "/following", {});
    const ids = [
      ...new Set(
        following
          .map((account) => account.id)
          .filter((friend) => friend && friend !== id)
      ),
    ];
    const friends = await mapConcurrent(ids, (friend) =>
      optional(() => user(friend), null)
    );
    return [...friends.filter(Boolean), await user(id)];
  }

  async function workouts(
    id,
    start = Date.UTC(2021, 0, 1, 4) / 1000,
    end = Date.now() / 1000
  ) {
    const items = await list(
      userPath(id) + "/workouts",
      { joins: "ride", sort_by: "-created" },
      start,
      end
    );
    return items.map((w) => ({
      id: w.id,
      user_id: w.user_id || id,
      created_at: w.created_at,
      fitness_discipline:
        w.fitness_discipline || w.ride?.fitness_discipline || "other",
      name: w.name || w.ride?.title || w.fitness_discipline || "Workout",
      ride: w.ride
        ? { id: w.ride.id || null, title: w.ride.title || w.name || "Workout" }
        : null,
      v2_total_video_watch_time_seconds:
        w.v2_total_video_watch_time_seconds ?? null,
    }));
  }

  async function rideFriends(id) {
    if (!id) return { count: 0, data: [] };
    const result = await optional(
      () =>
        get(
          "/api/ride/" + encodeURIComponent(id) + "/recent_following_workouts"
        ),
      { data: [] }
    );
    if (!Array.isArray(result.data)) throw new PelotonError(502);
    const data = result.data
      .map((w) => ({ id: w.id, user_id: w.user_id }))
      .filter((w) => w.id && w.user_id);
    return { count: data.length, data };
  }

  return {
    me: () => get("/api/me"),
    user,
    users,
    workouts,
    rideFriends,
    optional,
    calendar: (id) => get(userPath(id) + "/calendar"),
    workout: (id) => get(workoutPath(id)),
    performance: (id) => get(workoutPath(id) + "/performance_graph?every_n=2"),
  };
}
