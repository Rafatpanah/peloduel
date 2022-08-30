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

  const followinguserInfo = await Promise.all([
    ...following.data.map((e) => getUserData({ id: e.id })),
    getUserData({ id: user_id }),
  ]);

  const myUserInfo = await getUserData({ id: user_id });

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

  /*----- Call Function to Get Workout Summary List -----*/

  const workoutList = await getWorkoutList({ id: user_id });

  /*----- Call Function to Get Workout Details -----*/

  const allWorkoutDetails = await Promise.all(
    workoutList.map((singleWorkout) =>
      getWorkoutPerformanceGraph(singleWorkout.id)
    )
  );

  // const allRideDetails = await Promise.all(
  //   workoutList.map((singleWorkout) => getRideDetails(singleWorkout.peloton_id))
  // );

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

  // summarize main data from different APIs
  const summaries = {
    username: myUserInfo.username,
    id: myUserInfo.id,
    image_url: myUserInfo.image_url,
    allWorkoutDetails: allWorkoutDetails.map(
      (singleWorkout, workout_index) => ({
        average_summaries: singleWorkout.average_summaries,
        duration: workoutList[workout_index].v2_total_video_watch_time_seconds
          ? Math.min(
              workoutList[workout_index].v2_total_video_watch_time_seconds,
              singleWorkout.duration
            )
          : singleWorkout.duration,

        summaries: singleWorkout.summaries,
        fitness_discipline: workoutList[workout_index].fitness_discipline,
        created_at: workoutList[workout_index].created_at,
        id: workoutList[workout_index].id,
        name: workoutList[workout_index].name,
        title: workoutList[workout_index].ride.title,
        ride_id: workoutList[workout_index].ride.id,
        ride_description: workoutList[workout_index].ride.description ?? null,
        ride_duration: workoutList[workout_index].ride.duration,
        metrics: singleWorkout.metrics ?? null,
        seconds_since_pedaling_start:
          singleWorkout.seconds_since_pedaling_start ?? null,
      })
    ),
  };

  const allRideDetails = await Promise.all(
    summaries.allWorkoutDetails.map((singleWorkout) =>
      getRideDetails(singleWorkout.ride_id)
    )
  );
  const recentFollowingWorkouts = await Promise.all(
    summaries.allWorkoutDetails.map((singleWorkout) =>
      getRecentFollowingWorkouts(singleWorkout.ride_id)
    )
  );

  const allData = {
    summaries,
    // dateRangeForChallenge,
    // allFitnessDisciplines,
    // summaryCategories,
    // workoutList,
    // allWorkoutDetails,
    // allRideDetails,
    recentFollowingWorkouts,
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
  allData: {
    summaries,
    // dateRangeForChallenge,
    // allFitnessDisciplines,
    // summaryCategories,
    // workoutList,
    // allWorkoutDetails,
    // allRideDetails,
    recentFollowingWorkouts,
    session_id,
  },
}) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-YDYLK99FDH" });
  });

  // features
  // look at your single workout
  // look at trends over time (by time (15,20,30,45) / instructor )
  // compare to friends
  // compare any of your workouts to another of your workouts
  // compare any of your workouts to any of your friends workouts
  // issues
  // total summaries - some users have different categories
  // how to handle multiple friends having the same ride (right now works with 1)

  // console.log(summaries);
  // console.log(workoutList);
  // console.log(allWorkoutDetails);
  // console.log(allRideDetails);
  // console.log(recentFollowingWorkouts);
  // console.log(session_id);

  const [workoutToDisplay, setWorkoutToDisplay] = useState(() => ({
    workout_index: 0,
  }));

  // console.log("workout index: " + workoutToDisplay.workout_index);
  const lineChartDataRef = useRef(
    summaries.allWorkoutDetails[workoutToDisplay.workout_index].metrics?.map(
      (currMetric) =>
        currMetric.values.reduce((summary, value, index) => {
          return (summary = [
            ...summary,
            {
              x:
                summaries.allWorkoutDetails[workoutToDisplay.workout_index]
                  .seconds_since_pedaling_start[index] / 60,
              y: value,
            },
          ]);
        }, [])
    )
  );

  const totalSummariesRef = useRef([
    summaries.allWorkoutDetails[workoutToDisplay.workout_index].summaries,
  ]);
  const dateSummariesRef = useRef([
    summaries.allWorkoutDetails[workoutToDisplay.workout_index].created_at,
  ]);

  const totalSummariesUsersRef = useRef([summaries.username]);

  const [displayDataToggle, setDisplayDataToggle] = useState(
    () =>
      summaries.allWorkoutDetails[workoutToDisplay.workout_index].metrics.map(
        (currMetric) => ({
          display_name: currMetric.display_name,
          display_unit: currMetric.display_unit,
          status: true,
        })
      ),
    [workoutToDisplay]
  );

  // useEffect(() => {
  //   console.log("activate useEffect for workout toggle");
  //   handleWorkoutToggle(workoutToDisplay.workout_index);
  // }, []);

  const handleWorkoutToggle = (workoutSelected) => {
    console.log("handleWorkoutToggle");
    console.log(workoutSelected);

    totalSummariesRef.current = [
      summaries.allWorkoutDetails[workoutSelected].summaries,
    ];
    totalSummariesUsersRef.current = [summaries.username];
    dateSummariesRef.current = [
      summaries.allWorkoutDetails[workoutSelected].created_at,
    ];

    if (recentFollowingWorkouts[workoutSelected].count > 0) {
      // start progress bar
      NProgress.start();

      const workoutRequest = recentFollowingWorkouts[
        workoutSelected
      ].data.reduce(
        (summary, singleWorkout) =>
          (summary = [
            ...summary,
            {
              workoutID: singleWorkout.id,
              userID: singleWorkout.user_id,
              session_id: session_id,
            },
          ]),
        []
      );

      console.log("workoutRequest: ", workoutRequest);

      // put current user's data into the data to plot
      lineChartDataRef.current = summaries.allWorkoutDetails[
        workoutSelected
      ].metrics?.map((currMetric) =>
        currMetric.values.reduce((summary, value, index) => {
          return (summary = [
            ...summary,
            {
              x:
                summaries.allWorkoutDetails[workoutSelected]
                  .seconds_since_pedaling_start[index] / 60,
              y: value,
            },
          ]);
        }, [])
      );

      fetch("/api/workoutDetailsByID", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workoutRequest),
      })
        .then((response) => response.json())
        .then((data) => {
          console.log("data: ", data);
          // data is an array of users
          // each user has [workout, userinfo]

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

          lineChartDataRef.current = lineChartDataRef.current.map(
            (currMetric, metric_index) => [
              currMetric,

              ...newData.map(
                (user) =>
                  user[metric_index] ?? [
                    {
                      x: 0,
                      y: 0,
                    },
                    {
                      x: 0,
                      y: 0,
                    },
                  ]
              ),
            ]
          );
          console.log("lineChartDataRef: ", lineChartDataRef.current);

          totalSummariesRef.current = [
            ...totalSummariesRef.current,
            ...data.map((user) => user.workoutDetails.summaries),
          ];
          totalSummariesUsersRef.current = [
            ...totalSummariesUsersRef.current,
            ...data.map((user) => user.user.username),
          ];
          dateSummariesRef.current = [
            ...dateSummariesRef.current,
            ...data.map((user) => user.workoutInfo.created_at),
          ];

          // end progress bar
          NProgress.done();
          setWorkoutToDisplay(() => ({
            workout_index: workoutSelected,
          }));
        });
    } else {
      lineChartDataRef.current = summaries.allWorkoutDetails[
        workoutSelected
      ].metrics?.map((currMetric) =>
        currMetric.values.reduce((summary, value, index) => {
          return (summary = [
            ...summary,
            {
              x:
                summaries.allWorkoutDetails[workoutSelected]
                  .seconds_since_pedaling_start[index] / 60,
              y: value,
            },
          ]);
        }, [])
      );

      // console.log("lineChartDataRef: ", lineChartDataRef.current);
      setWorkoutToDisplay(() => ({
        workout_index: workoutSelected,
      }));
    }
  };

  // console.log("totalSummariesRef.current: ", totalSummariesRef.current);

  return (
    <div className={styles.container}>
      <Head>
        <title>Personal Stats</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className={styles.main}>
        <div>
          <h1 className={styles.title}>Pelotrack</h1>
          <p className={styles.description2}>This page is a work in progress</p>
          <p>WIP</p>
          <ul>
            <li>enforce first load to grab friends data if it exists</li>
            <li>
              handling different workout metrics for friends and main user
              (summaries and graphs)
            </li>
            <li>
              notify somewhere that data doesn&apos;t exist for missing
              categories
            </li>
            <li>ability to filter out friends from graphs/summaries</li>
            <li>
              add ability to compare user&apos;s arbitrary workout to another
              one
            </li>
            <li>
              add ability to compare user&apos;s arbitrary workout friends
              workout
            </li>
            <li>enable user login instead of using my id</li>
            <li>track mouse position and label graph for each user</li>
          </ul>
          <Link href="/">
            <a>Home Page</a>
          </Link>
          <br></br>
          <Image
            src={summaries.image_url}
            alt={summaries.username}
            width={100}
            height={100}
          />
        </div>
        <br></br>
        {recentFollowingWorkouts[workoutToDisplay.workout_index].count > 0 ? (
          <p className={styles.description}>
            {recentFollowingWorkouts[workoutToDisplay.workout_index].count} of
            your friends did the same workout!
          </p>
        ) : null}
        <br></br>
        <select
          name="workout"
          onChange={(event) => {
            handleWorkoutToggle(event.target.value);
          }}
        >
          {summaries.allWorkoutDetails.map((singleWorkout, index) => (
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
                singleWorkout.title +
                " (" +
                recentFollowingWorkouts[index].count +
                " friends)"}
            </option>
          ))}
        </select>
        <br></br>

        <div className={styles.box}>
          <table className={styles.card}>
            <thead>
              <tr>
                <th>User</th>
                <th>Date</th>
                {totalSummariesRef.current[0].map((totalValue) => (
                  <th key={totalValue.display_name}>
                    {totalValue.display_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {totalSummariesRef.current.map((user, index) => (
                <tr key={index}>
                  <td
                    style={{
                      color: stringToColor(
                        totalSummariesUsersRef.current[index]
                      ),
                    }}
                  >
                    {totalSummariesUsersRef.current[index]}
                  </td>
                  <td>
                    {new Date(
                      dateSummariesRef.current[index] * 1000
                    ).toLocaleString("en-US", {
                      // dateStyle: "short",
                      // timeStyle: "short",
                      // hourCycle: "h24",
                      month: "numeric",
                      day: "numeric",
                      timeZone: "America/New_York",
                    })}
                  </td>
                  {user.map((totalValue, index2) => (
                    <td key={index2}>{totalValue.value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <br></br>
        <br></br>

        {lineChartDataRef.current.map((currMetric, index) => (
          <LineGraph
            key={index}
            {...{
              margin: { top: 40, right: 50, bottom: 30, left: 50 },
              totalWidth: 800,
              totalHeight: 150,
              data: currMetric,
              lineLabel: totalSummariesUsersRef.current,
              title:
                summaries.allWorkoutDetails[workoutToDisplay.workout_index]
                  .metrics[index].display_name,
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
