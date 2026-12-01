import WorkoutStats from "../../components/WorkoutStats";
import { withSession } from "../../lib/session";

export const getServerSideProps = withSession(
  async (_context, session, api) => {
    const [profile, workouts] = await Promise.all([
      api.user(session.user_id),
      api.workouts(session.user_id),
    ]);
    return {
      props: {
        users: [{ id: profile.id, username: profile.username }],
        workouts: [workouts],
      },
    };
  },
);

export default function PersonalStats(props) {
  return <WorkoutStats {...props} personal />;
}
