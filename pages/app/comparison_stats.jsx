import WorkoutStats from "../../components/WorkoutStats";
import { withSession } from "../../lib/session";
import { mapConcurrent } from "../../lib/peloton";

export const getServerSideProps = withSession(
  async (_context, session, api) => {
    const profiles = await api.users(session.user_id);
    const workouts = await mapConcurrent(profiles, (user) => {
      const load = () => api.workouts(user.id);
      return user.id === session.user_id ? load() : api.optional(load, []);
    });
    return {
      props: {
        users: profiles.map(({ id, username }) => ({ id, username })),
        workouts,
      },
    };
  },
);

export default function ComparisonStats(props) {
  return <WorkoutStats {...props} />;
}
