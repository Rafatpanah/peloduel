/*----- Get Following -----*/

const getFollowingUsers = async ({ user_id, session_id }) =>
  fetch(`https://api.onepeloton.com/api/user/${user_id}/following`, {
    method: "GET",
    headers: {
      Cookie: `peloton_session_id=${session_id}`,
      "peloton-platform": "web",
      "Content-Type": "application/json",
    },
  }).then((response) => response.json());

/*----- Get User Information -----*/

const getUserData = async ({ user_id, session_id }) =>
  fetch(`https://api.onepeloton.com/api/user/${user_id}`, {
    method: "GET",
    headers: {
      Cookie: `peloton_session_id=${session_id}`,
      "peloton-platform": "web",
      "Content-Type": "application/json",
    },
  }).then((response) => response.json());

/*----- Creat Function to Get Workout Summary List -----*/

const getWorkoutList = async ({
  user_id,
  allData = [],
  currentPage = 0,
  morePagesAvailable = true,
  session_id,
  date: { start, end },
}) => {
  if (!morePagesAvailable) {
    return allData;
  }

  const { data = [], page_count } = await fetch(
    `https://api.onepeloton.com/api/user/${user_id}/workouts?page=${currentPage}&limit=10&sort_by=-created`,
    {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }
  )
    .then((response) => response.json())
    .catch(console.log);

  const filteredData = data.filter(
    (e) => e.created_at > date.start && e.created_at < date.end
  );

  return getWorkoutList({
    user_id,
    allData: allData.concat(filteredData),
    currentPage: currentPage + 1,
    morePagesAvailable:
      data.length === filteredData.length && currentPage < page_count,
    session_id,
    date: { start, end },
  });
};

/*----- Get Activity Calendar -----*/

const getUserCalendar = async ({ user_id, session_id }) => {
  return fetch(`https://api.onepeloton.com/api/user/${user_id}/calendar`, {
    method: "GET",
    headers: {
      Cookie: `peloton_session_id=${session_id}`,
      "peloton-platform": "web",
      "Content-Type": "application/json",
    },
  }).then((response) => response.json());
};

/*----- Get User Records -----*/

const getUserRecords = async ({ user_id, session_id }) => {
  return fetch(`https://api.onepeloton.com/api/user/${user_id}/overview`, {
    method: "GET",
    headers: {
      Cookie: `peloton_session_id=${session_id}`,
      "peloton-platform": "web",
      "Content-Type": "application/json",
    },
  }).then((response) => response.json());
};

const getWorkoutPerformanceGraph = async ({ workout_id, session_id }) => {
  return fetch(
    `https://api.onepeloton.com/api/workout/${workout_id}/performance_graph?every_n=2`,
    {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }
  ).then((response) => response.json());
};

async function getWorkoutsDetails(id) {
  return fetch(`https://api.onepeloton.com/api/workout/${id}`, {
    method: "GET",
    headers: {
      Cookie: `peloton_session_id=${session_id}`,
      "peloton-platform": "web",
      "Content-Type": "application/json",
    },
  }).then((response) => response.json());
}

const getRideDetails = async ({ ride_id, session_id }) =>
  fetch(`https://api.onepeloton.com/api/ride/${ride_id}/details`, {
    method: "GET",
    headers: {
      Cookie: `peloton_session_id=${session_id}`,
      "peloton-platform": "web",
      "Content-Type": "application/json",
    },
  }).then((response) => response.json());

const getRecentFollowingWorkouts = async ({ ride_id, session_id }) =>
  fetch(
    `https://api.onepeloton.com/api/ride/${ride_id}/recent_following_workouts`,
    {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }
  ).then((response) => response.json());

export {
  getFollowingUsers,
  getUserData,
  getWorkoutList,
  getUserCalendar,
  getUserRecords,
  getWorkoutPerformanceGraph,
  getRideDetails,
  getRecentFollowingWorkouts,
};
