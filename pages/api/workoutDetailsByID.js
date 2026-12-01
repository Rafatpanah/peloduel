import { allowMethod, cookie, readCookie, SESSION } from "../../lib/session";
import {
  createPelotonClient,
  mapConcurrent,
  PelotonError,
  validId,
} from "../../lib/peloton";

export default async function workoutDetails(req, res) {
  if (!allowMethod(req, res, "POST")) return;
  const session = await readCookie(req, SESSION);
  if (!session)
    return res
      .status(401)
      .json({ error: true, message: "Sign in to continue." });
  if (
    !Array.isArray(req.body) ||
    req.body.length === 0 ||
    !req.body.every(
      (row) =>
        validId(row?.userID) &&
        validId(row?.workoutID) &&
        (row.compareRide == null ||
          (row.userID === session.user_id && validId(row.compareRide)))
    )
  ) {
    return res.status(400).json({
      error: true,
      message: "Expected a list of user and workout IDs.",
    });
  }
  const api = createPelotonClient(session.accessToken);
  async function loadWorkout({ userID, workoutID }) {
    const [profile, workoutDetails, workoutInfo] = await Promise.all([
      api.user(userID),
      api.performance(workoutID),
      api.workout(workoutID),
    ]);
    return {
      user: { id: profile.id, username: profile.username },
      workoutDetails,
      workoutInfo,
    };
  }

  try {
    const groups = await mapConcurrent(req.body, async (row) => {
      const selection = { userID: row.userID, workoutID: row.workoutID };
      if (!row.compareRide) return [selection];
      const friends = await api.rideFriends(row.compareRide);
      return [
        selection,
        ...friends.data
          .filter((w) => w.id !== row.workoutID)
          .map((w) => ({
            userID: w.user_id,
            workoutID: w.id,
            optional: true,
          })),
      ];
    });
    const rows = await mapConcurrent(groups.flat(), (row) =>
      row.optional
        ? api.optional(() => loadWorkout(row), null)
        : loadWorkout(row)
    );
    return res.status(200).json(rows.filter(Boolean));
  } catch (error) {
    if (!(error instanceof PelotonError)) throw error;
    if (error.status === 401)
      res.setHeader("Set-Cookie", cookie(SESSION, "", 0));
    const status = [401, 403, 404, 429].includes(error.status)
      ? error.status
      : 502;
    return res.status(status).json({
      error: true,
      message: status === 401 ? "Sign in to continue." : error.message,
    });
  }
}
