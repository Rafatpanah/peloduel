import Head from "next/head";
import Image from "next/image";
import styles from "../../styles/Home.module.css";
import * as d3 from "d3";
import React, { useRef, useState, useEffect } from "react";
import crypto from "crypto";
import Link from "next/link";
import TagManager from "react-gtm-module";
import LineGraph from "../../components/line_graph";
import NProgress from "nprogress";

export async function getServerSideProps(context) {
  /*----- Set Date Range of Interest -----*/

  const dateRangeForChallenge = {
    start: Math.floor(
      new Date("2022-05-01T00:00:00.000-04:00").getTime() / 1000
    ),
    end: Math.floor(new Date("2022-12-01T00:00:00.000-04:00").getTime() / 1000),
    curr: new Date().getTime() / 1000,
  };

  /*----- Authenticate -----*/

  // authenticate a session and get my user ID
  const { session_id, user_id } = await fetch(
    "https://api.onepeloton.com/auth/login",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "pelotrack",
      },
      body: JSON.stringify({
        username_or_email: process.env.USERNAME_OR_EMAIL,
        password: process.env.PASSWORD,
      }),
    }
  ).then((response) => response.json());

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

  const userInfo = await Promise.all([
    ...following.data.map((e) => getUserData({ id: e.id })),
    getUserData({ id: user_id }),
  ]);

  const workoutList = await Promise.all([
    ...following.data.map((e) => getWorkoutList({ id: e.id })),
    getWorkoutList({ id: user_id }),
  ]);

  // console.log(userInfo);

  // const workoutList = await Promise.all([
  //   ...userInfo.data.map((e) => getWorkoutList({ id: e.id })),
  // ]);

  const allData = {
    userInfo,
    workoutList,
    session_id,
  };
  return {
    props: {
      allData,
    }, // will be passed to the page component as props
  };
}

function capitalizeFirstLetter(string) {
  return string[0].toUpperCase() + string.slice(1);
}

function stringToColor(string) {
  const userHash = parseInt(
    crypto.createHash("sha1").update(string).digest("hex").slice(0, 11),
    16
  ).toString();
  const s = 255;
  return (
    "rgb(" +
    (userHash.slice(0, 3) % s) +
    "," +
    (userHash.slice(4, 7) % s) +
    "," +
    (userHash.slice(8, 11) % s) +
    ")"
  );
}

export default function Home({
  allData: { userInfo, workoutList, session_id },
}) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-YDYLK99FDH" });
  });

  console.log("re-render");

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
      metrics: ["Pace", "Speed", "Elevation", "Heart Rate"],
    },
    { fitness_discipline: "strength", metrics: ["Heart Rate"] },
    { fitness_discipline: "yoga", metrics: ["Heart Rate"] },
    {
      fitness_discipline: "walking",
      metrics: ["Pace", "Speed", "Elevation", "Heart Rate"],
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
      metrics: ["Distance", "Elevation", "Calories", "Total Calories"],
    },
    { fitness_discipline: "strength", metrics: ["Calories", "Total Calories"] },
    { fitness_discipline: "yoga", metrics: ["Calories", "Total Calories"] },
    {
      fitness_discipline: "walking",
      metrics: ["Distance", "Elevation", "Calories", "Total Calories"],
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
    {
      workout_index: null,
    },
  ]);
  console.log("workoutToDisplay", workoutToDisplay);
  const [selectedUser, setSelectedUser] = useState(() => [
    {
      user_index: null,
    },
    {
      user_index: null,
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

  useEffect(() => {
    selectedUser.map((user, user_index) =>
      handleWorkoutToggle({
        workoutSelected: 0,
        userNumber: user_index,
      })
    );
  }, [selectedUser]);

  const handleUserSelect = ({ event, userNumber }) => {
    // reset lineChartDataRef
    lineChartDataRef.current = plotMetrics[
      selectedFitnessDiscipline
    ].metrics.map((metric) => [
      ...selectedUser.map((user) => [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
      ]),
    ]);

    // reset total summaries when changing users
    totalSummariesRef.current = totalMetrics[
      selectedFitnessDiscipline
    ].metrics.map((metric, metric_index) => ({
      display_name: metric,
      userValues: selectedUser.map((user, user_index) =>
        userNumber === user_index
          ? null
          : totalSummariesRef.current[metric_index].userValues[user_index]
      ),
    }));

    dateSummariesRef.current = selectedUser.map((user, user_index) =>
      userNumber === user_index ? null : dateSummariesRef.current[user_index]
    );

    setSelectedUser((state) => [
      ...state.map((user, user_index) =>
        user_index === userNumber ? { user_index: parseInt(event) } : user
      ),
    ]);
    setWorkoutToDisplay((state) => [
      ...state.map((user, user_index) =>
        user_index === userNumber ? { workout_index: 0 } : user
      ),
    ]);
    // console.log(selectedUser, workoutToDisplay);
  };

  const handleFitnessDisciplineSelect = ({ event }) => {
    lineChartDataRef.current = plotMetrics[event.target.value].metrics.map(
      (metric) => [
        ...selectedUser.map((user) => [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ]),
      ]
    );

    totalSummariesRef.current = totalMetrics[event.target.value].metrics.map(
      (metric) => ({
        display_name: metric,
        userValues: selectedUser.map((user) => null),
      })
    );
    dateSummariesRef.current = selectedUser.map((user, user_index) => null);
    console.log("totalSummariesRef.current", totalSummariesRef.current);

    console.log("run event fitnessDiscipline", lineChartDataRef.current);

    setSelectedUser(() =>
      selectedUser.map((user, user_index) => ({
        user_index: null,
      }))
    );

    setSelectedFitnessDiscipline(() => event.target.value);
  };

  const handleWorkoutToggle = ({ workoutSelected, userNumber }) => {
    console.log(
      "handleWorkoutToggle",
      workoutSelected,
      userNumber,
      selectedUser[userNumber].user_index
    );
    if (selectedUser[userNumber].user_index === null) {
      return;
    }
    if (
      workoutList[selectedUser[userNumber].user_index].filter(
        (singleWorkout) =>
          singleWorkout.fitness_discipline ===
          plotMetrics[selectedFitnessDiscipline].fitness_discipline
      ).length === 0
    ) {
      return;
    }

    // totalSummariesRef.current = [
    //   summaries.allWorkoutDetails[workoutSelected].summaries,
    // ];
    // totalSummariesUsersRef.current = [summaries.username];
    // dateSummariesRef.current = [
    //   summaries.allWorkoutDetails[workoutSelected].created_at,
    // ];

    // start progress bar
    NProgress.start();

    console.log(
      "selectedUser",
      selectedUser,
      "userNumber",
      userNumber,
      "workoutSelected",
      workoutSelected,
      "selectedFitnessDiscipline",
      selectedFitnessDiscipline
    );

    const workoutRequest = [
      {
        workoutID: workoutList[selectedUser[userNumber].user_index].filter(
          (singleWorkout) =>
            singleWorkout.fitness_discipline ===
            plotMetrics[selectedFitnessDiscipline].fitness_discipline
        )[workoutSelected].id,
        userID: workoutList[selectedUser[userNumber].user_index].filter(
          (singleWorkout) =>
            singleWorkout.fitness_discipline ===
            plotMetrics[selectedFitnessDiscipline].fitness_discipline
        )[workoutSelected].user_id,
        session_id: session_id,
      },
    ];

    console.log("workoutRequest", workoutRequest);

    fetch("/api/workoutDetailsByID", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(workoutRequest),
    })
      .then((response) => response.json())
      .then((data) => {
        console.log("data: ", data);
        // data is an array of users

        const newData = data.map((user, user_index) =>
          user.workoutDetails.metrics?.map((currMetric) =>
            currMetric.values.reduce((summary, value, index) => {
              return (summary = [
                ...summary,
                {
                  x:
                    data[user_index].workoutDetails
                      .seconds_since_pedaling_start[index] / 60,
                  y: value,
                },
              ]);
            }, [])
          )
        );
        console.log("newData: ", newData);

        const allUserMetricSummary = plotMetrics[
          selectedFitnessDiscipline
        ].metrics.reduce((allMetricSummary, metric, metric_index) => {
          // for each possible metric title
          console.log("Searching: " + metric);
          allMetricSummary = [
            ...allMetricSummary,
            {
              display_name: metric,
              values: data[0].workoutDetails.metrics?.reduce(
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
                                  data[0].workoutDetails
                                    .seconds_since_pedaling_start[index] / 60,
                                y: value,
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
              )[0],
            },
          ];
          return allMetricSummary;
        }, []);

        console.log("allUserMetricSummary", allUserMetricSummary);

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
          console.log("Searching: " + metric);
          allMetricSummary = [
            ...allMetricSummary,
            {
              display_name: metric,
              values: data[0].workoutDetails.summaries?.reduce(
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
              )[0],
            },
          ];
          return allMetricSummary;
        }, []);

        lineChartDataRef.current = plotMetrics[
          selectedFitnessDiscipline
        ].metrics.map((metric, metric_index) =>
          selectedUser.map((user, user_index) =>
            userNumber === user_index
              ? allUserMetricSummary[metric_index].values
                ? allUserMetricSummary[metric_index].values
                : [
                    { x: 0, y: 0 },
                    { x: 0, y: 0 },
                  ]
              : lineChartDataRef.current[metric_index][user_index]
          )
        );

        // console.log("lineChartDataRef: ", lineChartDataRef.current);

        totalSummariesRef.current = totalMetrics[
          selectedFitnessDiscipline
        ].metrics.map((metric, metric_index) => ({
          display_name: metric,
          userValues: selectedUser.map((user, user_index) =>
            userNumber === user_index
              ? allUserTotalSummary[metric_index].values
                ? allUserTotalSummary[metric_index].values
                : []
              : totalSummariesRef.current[metric_index].userValues[user_index]
          ),
        }));

        console.log("totalSummariesRef.current", totalSummariesRef.current);

        dateSummariesRef.current = selectedUser.map((user, user_index) =>
          userNumber === user_index
            ? data[0].workoutInfo.created_at
              ? data[0].workoutInfo.created_at
              : null
            : dateSummariesRef.current[user_index]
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

  return (
    <div className={styles.container}>
      <Head>
        <title>Comparison</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className={styles.main}>
        <div>
          <h1 className={styles.title}>Pelotrack</h1>
          <p className={styles.description2}>This page is a work in progress</p>

          <br></br>
          <div className={styles.description2}>
            <Link href="/">
              <a>Home</a>
            </Link>
          </div>
        </div>
        <br></br>
        <label>Fitness Discipline</label>
        <select
          className={styles.dropDown}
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
        <br></br>

        <label>User 1</label>
        <select
          className={styles.dropDown}
          name="user1"
          onChange={(event) => {
            handleUserSelect({ event: event.target.value, userNumber: 0 });
          }}
          value={selectedUser[0].user_index ?? ""}
        >
          <option value="" disabled={true}>
            Select User 1
          </option>
          {userInfo.map((user, index) => (
            <option key={index} value={index}>
              {user.username}
            </option>
          ))}
        </select>
        <br></br>
        <label>User 2</label>
        <select
          className={styles.dropDown}
          name="user2"
          onChange={(event) => {
            handleUserSelect({ event: event.target.value, userNumber: 1 });
          }}
          value={selectedUser[1].user_index ?? ""}
        >
          <option value="" disabled={true}>
            Select User 2
          </option>
          {userInfo.map((user, index) => (
            <option key={index} value={index}>
              {user.username}
            </option>
          ))}
        </select>

        <br></br>

        <label>Workout 1</label>
        <select
          className={styles.dropDown}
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
            : workoutList[selectedUser[0].user_index]
                .filter(
                  (singleWorkout) =>
                    singleWorkout.fitness_discipline ===
                    plotMetrics[selectedFitnessDiscipline].fitness_discipline
                )
                .map((singleWorkout, index) => (
                  <option key={index} value={index}>
                    {new Date(singleWorkout.created_at * 1000).toLocaleString(
                      "en-US",
                      {
                        // dateStyle: "short",
                        // timeStyle: "short",
                        // hourCycle: "h24",
                        month: "numeric",
                        day: "numeric",
                        timeZone: "America/New_York",
                      }
                    ) +
                      " | " +
                      singleWorkout.ride.title}
                  </option>
                ))}
        </select>

        <br></br>

        <label>Workout 2</label>
        <select
          className={styles.dropDown}
          name="workout2"
          onChange={(event) => {
            handleWorkoutToggle({
              workoutSelected: event.target.value,
              userNumber: 1,
            });
          }}
          value={workoutToDisplay[1].workout_index ?? ""}
        >
          {selectedUser[1].user_index == null
            ? null
            : workoutList[selectedUser[1].user_index]
                .filter(
                  (singleWorkout) =>
                    singleWorkout.fitness_discipline ===
                    plotMetrics[selectedFitnessDiscipline].fitness_discipline
                )
                .map((singleWorkout, index) => (
                  <option key={index} value={index}>
                    {new Date(singleWorkout.created_at * 1000).toLocaleString(
                      "en-US",
                      {
                        // dateStyle: "short",
                        // timeStyle: "short",
                        // hourCycle: "h24",
                        month: "numeric",
                        day: "numeric",
                        timeZone: "America/New_York",
                      }
                    ) +
                      " | " +
                      singleWorkout.ride.title}
                  </option>
                ))}
        </select>

        <br></br>
        <br></br>

        <div className={styles.box}>
          <table className={styles.card}>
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
              {selectedUser.map((user, user_index2) => (
                <tr key={user_index2}>
                  <td
                    style={{
                      color: stringToColor(
                        userInfo[selectedUser[user_index2].user_index]
                          ?.username ?? " "
                      ),
                    }}
                  >
                    {userInfo[selectedUser[user_index2].user_index]?.username ??
                      null}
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
              ))}
            </tbody>
          </table>
        </div>

        <br></br>
        <br></br>

        {lineChartDataRef.current?.map((currMetric, metric_index) => (
          <LineGraph
            key={metric_index}
            {...{
              margin: { top: 30, right: 50, bottom: 30, left: 50 },
              totalWidth: 800,
              totalHeight: 180,
              data: currMetric,
              lineLabel: [
                userInfo[selectedUser[0].user_index ?? 0].username,
                userInfo[selectedUser[1].user_index ?? 0].username,
              ],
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
