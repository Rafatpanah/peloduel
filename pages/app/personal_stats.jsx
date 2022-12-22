import Head from "next/head";
import Image from "next/image";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import TagManager from "react-gtm-module";
import LineGraph from "../../components/line_graph";
import NProgress from "nprogress";
import { indexToColor, stringToColor, verify } from "../../components/util";
import { css } from "@emotion/react";

export async function getServerSideProps(context) {
  /*----- Set Date Range of Interest -----*/

  const dateRangeForChallenge = {
    start: Math.floor(
      new Date("2021-01-01T00:00:00.000-04:00").getTime() / 1000
    ),
    end: Math.floor(new Date().getTime() / 1000),
    curr: new Date().getTime() / 1000,
  };

  /*----- Authenticate -----*/

  const JWTsecret = process.env.SECRET;

  try {
    var { session_id, user_id } = await verify({
      token: context.req.cookies.JWTCookie,
      secret: JWTsecret,
    });
  } catch (err) {
    console.log("not verified");
    context.res.setHeader(
      "Set-Cookie",
      `JWTCookie=0; httpOnly=true; secure=${
        process.env.NODE_ENV !== "development"
      }; sameSite=strict; expires=${new Date(0)}; max-age=-1; path=/`
    );

    return {
      redirect: {
        permanent: false,
        destination: "/login",
      },
    };
  }

  /*----- Get Activity Calendar -----*/

  async function getUserCalendar({ id }) {
    return fetch(`https://api.onepeloton.com/api/user/${user_id}/calendar`, {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }).then((response) => response.json());
  }

  /*----- Get User Records -----*/

  async function getUserRecords({ id }) {
    return fetch(`https://api.onepeloton.com/api/user/${user_id}/overview`, {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }).then((response) => response.json());
  }

  /*----- Get User Information -----*/

  /*----- Get User Information -----*/

  async function getUserData({ id }) {
    return fetch(`https://api.onepeloton.com/api/user/${id}`, {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }).then((response) => response.json());
  }

  /*----- Creat Function to Get Workout Summary List -----*/

  async function getWorkoutList({
    id,
    allData = [],
    currentPage = 0,
    morePagesAvailable = true,
  }) {
    if (!morePagesAvailable) {
      return allData;
    }

    const { data = [], page_count } = await fetch(
      `https://api.onepeloton.com/api/user/${id}/workouts?joins=ride&page=${currentPage}&limit=40&sort_by=-created`,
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
      (e) =>
        e.created_at > dateRangeForChallenge.start &&
        e.created_at < dateRangeForChallenge.end
    );

    return getWorkoutList({
      id,
      allData: allData.concat(filteredData),
      currentPage: currentPage + 1,
      morePagesAvailable:
        data.length === filteredData.length && currentPage < page_count,
    });
  } // end of getWorkoutList

  /*----- Creat Function to Get Workout Details -----*/

  async function getWorkoutPerformanceGraph(id) {
    // console.log("Reading workout details for ID ", id);
    return fetch(
      `https://api.onepeloton.com/api/workout/${id}/performance_graph?every_n=2`,
      {
        method: "GET",
        headers: {
          Cookie: `peloton_session_id=${session_id}`,
          "peloton-platform": "web",
          "Content-Type": "application/json",
        },
      }
    ).then((response) => response.json());
  } // end of getWorkoutDetails

  async function getWorkoutsDetails(id) {
    // console.log("Reading workout details for ID ", id);
    return fetch(`https://api.onepeloton.com/api/workout/${id}`, {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }).then((response) => response.json());
  } // end of getWorkoutDetails

  async function getRideDetails(id) {
    // console.log("Reading workout details for ID ", id);
    return fetch(`https://api.onepeloton.com/api/ride/${id}/details`, {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }).then((response) => response.json());
  } // end of getWorkoutDetails

  async function getRecentFollowingWorkouts(id) {
    return fetch(
      `https://api.onepeloton.com/api/ride/${id}/recent_following_workouts`,
      {
        method: "GET",
        headers: {
          Cookie: `peloton_session_id=${session_id}`,
          "peloton-platform": "web",
          "Content-Type": "application/json",
        },
      }
    ).then((response) => response.json());
  } // end of getWorkoutDetails

  // workout categories and different possible scale factors
  const allFitnessDisciplines = [
    { name: "cycling", scaleFactor: [1.0, 1.0, 1.0] },
    { name: "bike_bootcamp", scaleFactor: [1.0, 1.0, 1.0] },
    { name: "running", scaleFactor: [1.0, 1.0, 1.0] },
    { name: "strength", scaleFactor: [1.0, 0.75, 1.0] },
    { name: "yoga", scaleFactor: [1.0, 0.75, 1.0] },
    { name: "walking", scaleFactor: [1.0, 0.6, 1.0] },
    { name: "stretching", scaleFactor: [1.0, 0.3, 0.0] },
    { name: "meditation", scaleFactor: [1.0, 0.15, 0.0] },
  ];

  const summaryCategories = [
    "count",
    "minutes",
    "calories",
    "output",
    "distance",
  ];

  /*----- Get Following -----*/

  const following = await fetch(
    `https://api.onepeloton.com/api/user/${user_id}/following`,
    {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }
  ).then((response) => response.json());

  // console.log(following.data);

  const userInfo = await Promise.all([getUserData({ id: user_id })]);

  const workoutList = await Promise.all([getWorkoutList({ id: user_id })]);

  const recentFollowingWorkouts = await Promise.all([
    ...workoutList[0].map((singleWorkout) =>
      getRecentFollowingWorkouts(singleWorkout.ride.id)
    ),
  ]);

  const workoutListComb = workoutList.map((user) =>
    user.map((singleWorkout, index) => ({
      workout: singleWorkout,
      followingWorkouts: recentFollowingWorkouts[index],
    }))
  );

  // console.log(userInfo);

  // const workoutList = await Promise.all([
  //   ...userInfo.data.map((e) => getWorkoutList({ id: e.id })),
  // ]);

  const allData = {
    session_id,
    workoutListComb,
    // userInfo,
    // workoutList,
    // recentFollowingWorkouts,
  };
  return {
    props: {
      allData,
    }, // will be passed to the page component as props
  };
}

export default function Home({
  allData: {
    session_id,
    workoutListComb,
    // userInfo,
    // workoutList,
    // recentFollowingWorkouts,
  },
}) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
  });

  // console.log("re-render");
  // console.log(
  //   // "workoutList",
  //   // workoutList,
  //   // "recentFollowingWorkouts",
  //   // recentFollowingWorkouts,
  //   "workoutListComb",
  //   workoutListComb
  // );
  // console.log("workoutListComb", workoutListComb);

  const plotMetrics = [
    {
      fitness_discipline: "cycling",
      metrics: ["Output", "Cadence", "Resistance", "Speed", "Heart Rate"],
    },
    {
      fitness_discipline: "bike_bootcamp",
      metrics: ["Output", "Cadence", "Resistance", "Speed", "Heart Rate"],
    },
    {
      fitness_discipline: "running",
      metrics: ["Output", "Pace", "Incline", "Elevation", "Heart Rate"],
    },
    { fitness_discipline: "strength", metrics: ["Heart Rate"] },
    { fitness_discipline: "yoga", metrics: ["Heart Rate"] },
    {
      fitness_discipline: "walking",
      metrics: ["Output", "Pace", "Incline", "Elevation", "Heart Rate"],
    },
    { fitness_discipline: "stretching", metrics: ["Heart Rate"] },
    { fitness_discipline: "meditation", metrics: ["Heart Rate"] },
  ];
  const totalMetrics = [
    {
      fitness_discipline: "cycling",
      metrics: ["Total Output", "Distance", "Calories", "Total Calories"],
    },
    {
      fitness_discipline: "bike_bootcamp",
      metrics: ["Total Output", "Distance", "Calories", "Total Calories"],
    },
    {
      fitness_discipline: "running",
      metrics: [
        "Total Output",
        "Distance",
        "Elevation",
        "Calories",
        "Total Calories",
      ],
    },
    { fitness_discipline: "strength", metrics: ["Calories", "Total Calories"] },
    { fitness_discipline: "yoga", metrics: ["Calories", "Total Calories"] },
    {
      fitness_discipline: "walking",
      metrics: [
        "Total Output",
        "Distance",
        "Elevation",
        "Calories",
        "Total Calories",
      ],
    },
    {
      fitness_discipline: "stretching",
      metrics: ["Calories", "Total Calories"],
    },
    { fitness_discipline: "meditation", metrics: [] },
  ];

  // console.log(userInfo);
  // console.log(workoutList);

  const [workoutToDisplay, setWorkoutToDisplay] = useState(() => [
    {
      workout_index: null,
    },
  ]);
  // console.log("workoutToDisplay", workoutToDisplay);
  const [selectedUser, setSelectedUser] = useState(() => [
    {
      user_index: 0,
    },
  ]);
  const [selectedFitnessDiscipline, setSelectedFitnessDiscipline] = useState(
    () => 0
  );

  // console.log("workout index: " + workoutToDisplay.workout_index);
  const lineChartDataRef = useRef([]);

  const totalSummariesRef = useRef(
    totalMetrics[selectedFitnessDiscipline].metrics.map((metric) => ({
      display_name: metric,
      userValues: selectedUser.map((user) => null),
    }))
  );

  const dateSummariesRef = useRef([]);
  const userSummariesRef = useRef(" ");

  useEffect(() => {
    selectedUser.map((user, user_index) =>
      handleWorkoutToggle({
        workoutSelected: 0,
        userNumber: user_index,
      })
    );
  }, [selectedUser, selectedFitnessDiscipline]);

  const [workoutListFiltered, setWorkoutListFiltered] = useState(() =>
    workoutListComb[selectedUser[0].user_index].filter(
      (singleWorkout) =>
        singleWorkout.workout.fitness_discipline ===
        plotMetrics[selectedFitnessDiscipline].fitness_discipline
    )
  );

  useEffect(() => {
    setWorkoutListFiltered(() =>
      workoutListComb[selectedUser[0].user_index].filter(
        (singleWorkout) =>
          singleWorkout.workout.fitness_discipline ===
          plotMetrics[selectedFitnessDiscipline].fitness_discipline
      )
    );
  }, [selectedUser, selectedFitnessDiscipline]);

  useEffect(
    () =>
      handleWorkoutToggle({
        workoutSelected: 0,
        userNumber: 0,
      }),
    [workoutListFiltered]
  );

  const handleFitnessDisciplineSelect = ({ event }) => {
    lineChartDataRef.current = plotMetrics[event.target.value].metrics.map(
      (metric) => [
        ...selectedUser.map((user) => [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ]),
      ]
    );

    totalSummariesRef.current = null;
    dateSummariesRef.current = null;
    userSummariesRef.current = " ";
    totalSummariesRef.current = totalMetrics[event.target.value].metrics.map(
      (metric) => ({
        display_name: metric,
        userValues: selectedUser.map((user) => null),
      })
    );
    dateSummariesRef.current = selectedUser.map((user, user_index) => null);
    // userSummariesRef.current = selectedUser.map((user, user_index) => null);
    // console.log("totalSummariesRef.current", totalSummariesRef.current);

    // console.log("run event fitnessDiscipline", lineChartDataRef.current);

    setSelectedFitnessDiscipline(() => event.target.value);
  };

  const handleWorkoutToggle = ({ workoutSelected, userNumber }) => {
    // console.log(
    //   "handleWorkoutToggle",
    //   workoutSelected,
    //   userNumber,
    //   selectedUser[userNumber].user_index
    // );
    if (selectedUser[userNumber].user_index === null) {
      return;
    }

    // totalSummariesRef.current = [
    //   summaries.allWorkoutDetails[workoutSelected].summaries,
    // ];
    // totalSummariesUsersRef.current = [summaries.username];
    // dateSummariesRef.current = [
    //   summaries.allWorkoutDetails[workoutSelected].created_at,
    // ];

    const workoutListFiltered = workoutListComb[
      selectedUser[0].user_index
    ].filter(
      (singleWorkout) =>
        singleWorkout.workout.fitness_discipline ===
        plotMetrics[selectedFitnessDiscipline].fitness_discipline
    );

    if (workoutListFiltered.length === 0) {
      // console.log("exit", workoutListFiltered.length);
      totalSummariesRef.current = null;
      totalSummariesRef.current = totalMetrics[
        selectedFitnessDiscipline
      ].metrics.map((metric) => ({
        display_name: metric,
        userValues: selectedUser.map((user) => null),
      }));
      lineChartDataRef.current = null;
      lineChartDataRef.current = plotMetrics[
        selectedFitnessDiscipline
      ].metrics.map((metric) => [
        ...selectedUser.map((user) => [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ]),
      ]);
      dateSummariesRef.current = selectedUser.map((user, user_index) => null);
      userSummariesRef.current = selectedUser.map((user, user_index) => " ");
      return;
    }

    // start progress bar
    NProgress.start();

    // console.log(
    //   "selectedUser",
    //   selectedUser,
    //   "userNumber",
    //   userNumber,
    //   "workoutSelected",
    //   workoutSelected,
    //   "selectedFitnessDiscipline",
    //   selectedFitnessDiscipline,
    //   "workoutListFiltered",
    //   workoutListFiltered
    // );

    const workoutRequest =
      workoutListFiltered[workoutSelected].followingWorkouts.count > 0
        ? [
            {
              workoutID: workoutListFiltered[workoutSelected].workout.id,
              userID: workoutListFiltered[workoutSelected].workout.user_id,
              session_id: session_id,
            },
            ...workoutListFiltered[workoutSelected].followingWorkouts.data.map(
              (followingWorkout) => ({
                workoutID: followingWorkout.id,
                userID: followingWorkout.user_id,
                session_id: session_id,
              })
            ),
          ]
        : [
            {
              workoutID: workoutListFiltered[workoutSelected].workout.id,
              userID: workoutListFiltered[workoutSelected].workout.user_id,
              session_id: session_id,
            },
          ];
    // console.log("workoutRequest", workoutRequest);

    fetch("/api/workoutDetailsByID", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(workoutRequest),
    })
      .then((response) => response.json())
      .then((data) => {
        // console.log("data: ", data);
        // data is an array of users

        const allUserMetricSummary = plotMetrics[
          selectedFitnessDiscipline
        ].metrics.reduce((allMetricSummary, metric, metric_index) => {
          // for each possible metric title
          // console.log("Searching: " + metric);
          allMetricSummary = [
            ...allMetricSummary,
            {
              display_name: metric,
              values: data.map(
                (user) =>
                  user.workoutDetails.metrics?.reduce(
                    (singleMetricSummary, currMetric) => {
                      currMetric.display_name === metric
                        ? (singleMetricSummary = [
                            ...singleMetricSummary,
                            currMetric.values.reduce(
                              (singleMetricSummaryFound, value, index) => {
                                return (singleMetricSummaryFound = [
                                  ...singleMetricSummaryFound,
                                  {
                                    x:
                                      user.workoutDetails
                                        .seconds_since_pedaling_start[index] /
                                      60,
                                    y: value ?? 0,
                                  },
                                ]);
                              },
                              []
                            ),
                          ])
                        : null;
                      return singleMetricSummary;
                    },
                    []
                  )[0]
              ),
            },
          ];
          return allMetricSummary;
        }, []);

        // console.log("allUserMetricSummary", allUserMetricSummary);

        // totalSummariesRef.current = totalMetrics[
        //   selectedFitnessDiscipline
        // ].metrics.map((metric) => ({
        //   display_name: metric,
        //   userValues: selectedUser.map((user) => ({
        //     value: null,
        //   })),
        // }));

        const allUserTotalSummary = totalMetrics[
          selectedFitnessDiscipline
        ].metrics.reduce((allMetricSummary, metric, metric_index) => {
          // for each possible metric title
          // console.log("Searching: " + metric);
          allMetricSummary = [
            ...allMetricSummary,
            {
              display_name: metric,
              values: data.map(
                (user) =>
                  user.workoutDetails.summaries?.reduce(
                    (singleMetricSummary, currMetric) => {
                      currMetric.display_name === metric
                        ? (singleMetricSummary = [
                            ...singleMetricSummary,
                            currMetric,
                          ])
                        : null;
                      return singleMetricSummary;
                    },
                    []
                  )[0]
              ),
            },
          ];
          return allMetricSummary;
        }, []);

        lineChartDataRef.current = plotMetrics[
          selectedFitnessDiscipline
        ].metrics.map((metric, metric_index) =>
          data.map((user, user_index) =>
            allUserMetricSummary[metric_index].values[user_index]
              ? allUserMetricSummary[metric_index].values[user_index]
              : [
                  { x: 0, y: 0 },
                  { x: 0, y: 0 },
                ]
          )
        );

        // console.log("lineChartDataRef: ", lineChartDataRef.current);

        totalSummariesRef.current = totalMetrics[
          selectedFitnessDiscipline
        ].metrics.map((metric, metric_index) => ({
          display_name: metric,
          userValues: data.map((user, user_index) =>
            allUserTotalSummary[metric_index].values[user_index]
              ? allUserTotalSummary[metric_index].values[user_index]
              : null
          ),
        }));

        // console.log("totalSummariesRef.current", totalSummariesRef.current);

        dateSummariesRef.current = data.map((singleWorkout) =>
          singleWorkout.workoutInfo.created_at
            ? singleWorkout.workoutInfo.created_at
            : null
        );

        userSummariesRef.current = data.map((singleWorkout) =>
          singleWorkout.user.username ? singleWorkout.user.username : null
        );

        // end progress bar
        NProgress.done();

        setWorkoutToDisplay((state) => [
          ...state.map((user, user_index) =>
            user_index === userNumber
              ? { workout_index: workoutSelected }
              : user
          ),
        ]);
      });
  };

  // console.log("totalSummariesRef.current: ", totalSummariesRef.current);
  // console.log("workoutListFiltered", workoutListFiltered);

  return (
    <div>
      <Head>
        <title>Individual Stats</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          min-height: 80vh;
          text-align: center;
          padding: 20px;
        `}
      >
        <div>
          <p
            css={css`
              font-size: min(5vw, 20px);
            `}
          >
            Compare your workouts with any friends that have taken the same
            class!
          </p>
        </div>
        <div
          css={css`
            padding: 10px;
          `}
        >
          <Link href="/app">
            <a
              css={css`
                font-size: min(4vw, 16px);
                color: blue;
              `}
            >
              Home
            </a>
          </Link>
        </div>

        <div
          css={css`
            border: solid;
            border-radius: 15px;
            border-width: 2px;
            padding: 10px;
            width: min(90%, 600px);
            margin: 0 auto;
            & > * {
              display: block;
              align-content: center;
              text-align: center;
              font-size: min(4vw, 16px);
              margin: 0 auto 0 auto;
              padding: 5px;
              width: min(90%, 500px);
            }
            & > :last-of-type {
              margin-bottom: 10px;
            }
          `}
        >
          <label>Fitness Discipline</label>
          <select
            name="fitnessDiscipline"
            onChange={(event) => {
              handleFitnessDisciplineSelect({ event });
            }}
            value={selectedFitnessDiscipline ?? ""}
          >
            <option value="" disabled={true}>
              Select Fitness Discipline
            </option>

            {plotMetrics.map((metric, index) => (
              <option key={index} value={index}>
                {metric.fitness_discipline}
              </option>
            ))}
          </select>

          <label>Select Workout</label>
          <select
            name="workout1"
            onChange={(event) => {
              handleWorkoutToggle({
                workoutSelected: event.target.value,
                userNumber: 0,
              });
            }}
            value={workoutToDisplay[0].workout_index ?? ""}
          >
            {selectedUser[0].user_index == null
              ? null
              : workoutListFiltered.map((singleWorkout, index) => (
                  <option key={index} value={index}>
                    {workoutListFiltered[index].followingWorkouts.count > 0
                      ? workoutListFiltered[index].followingWorkouts.count > 1
                        ? new Date(
                            singleWorkout.workout.created_at * 1000
                          ).toLocaleString("en-US", {
                            // dateStyle: "short",
                            // timeStyle: "short",
                            // hourCycle: "h24",
                            month: "numeric",
                            day: "numeric",
                            timeZone: "America/New_York",
                          }) +
                          " | " +
                          singleWorkout.workout.ride.title +
                          " | " +
                          workoutListFiltered[index].followingWorkouts.count +
                          " friends did this workout"
                        : new Date(
                            singleWorkout.workout.created_at * 1000
                          ).toLocaleString("en-US", {
                            // dateStyle: "short",
                            // timeStyle: "short",
                            // hourCycle: "h24",
                            month: "numeric",
                            day: "numeric",
                            timeZone: "America/New_York",
                          }) +
                          " | " +
                          singleWorkout.workout.ride.title +
                          " | " +
                          workoutListFiltered[index].followingWorkouts.count +
                          " friend did this workout"
                      : new Date(
                          singleWorkout.workout.created_at * 1000
                        ).toLocaleString("en-US", {
                          // dateStyle: "short",
                          // timeStyle: "short",
                          // hourCycle: "h24",
                          month: "numeric",
                          day: "numeric",
                          timeZone: "America/New_York",
                        }) +
                        " | " +
                        singleWorkout.workout.ride.title}
                  </option>
                ))}
          </select>
        </div>

        <div>
          <table
            css={css`
              font-size: min(16px, 2.3vw);
              border: solid;
              border-radius: 15px;
              border-width: 2px;
              padding: 10px;
              width: min(90%, 600px);
              margin: 20px auto;
              & > :is(thead, tbody) tr:nth-of-type(2n) {
                background-color: rgba(0, 0, 0, 0.08);
              }
            `}
          >
            <thead>
              <tr>
                <th>User</th>
                <th>Date</th>
                {totalSummariesRef.current.map((metric, metric_index) => (
                  <th key={metric_index}>{metric.display_name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {totalSummariesRef.current[0].userValues.map(
                (user, user_index2) => (
                  <tr key={user_index2}>
                    <td
                      style={{
                        // color: stringToColor(
                        //   userSummariesRef.current[user_index2]
                        // ),
                        color: indexToColor(user_index2),
                      }}
                    >
                      {userSummariesRef.current[user_index2]}
                    </td>
                    <td>
                      {dateSummariesRef.current[user_index2]
                        ? new Date(
                            dateSummariesRef.current[user_index2] * 1000
                          ).toLocaleString("en-US", {
                            // dateStyle: "short",
                            // timeStyle: "short",
                            // hourCycle: "h24",
                            month: "numeric",
                            day: "numeric",
                            timeZone: "America/New_York",
                          })
                        : null}
                    </td>
                    {totalSummariesRef.current.map((metric, metric_index) => (
                      <td key={metric_index}>
                        {metric.userValues[user_index2]?.value ?? null}
                      </td>
                    ))}
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>

        {lineChartDataRef.current?.map((currMetric, metric_index) => (
          <LineGraph
            key={metric_index}
            {...{
              margin: { top: 40, right: 50, bottom: 30, left: 50 },
              totalWidth: 800,
              totalHeight: 180,
              data: currMetric,
              lineLabel: userSummariesRef.current,
              // lineLabel: currMetric.map(() => "asdf"),
              title:
                plotMetrics[selectedFitnessDiscipline].metrics[metric_index],
              // plotMultipleLines:
              //   summaries.allWorkoutDetails[workoutToDisplay.workout_index]
              //     .metrics.length > 1
              //     ? true
              //     : false,
            }}
          />
        ))}
      </main>
    </div>
  );
}
