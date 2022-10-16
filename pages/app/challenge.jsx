import Head from "next/head";
import Image from "next/image";
import * as d3 from "d3";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import TagManager from "react-gtm-module";
import {
  indexToColor,
  stringToColor,
  verify,
  capitalizeFirstLetter,
} from "../../components/util";
import { css } from "@emotion/react";

export async function getServerSideProps(context) {
  const { start, end } = context.query;

  if (start === undefined || end === undefined) {
    return {
      redirect: {
        permanent: false,
        destination: "/app",
      },
    };
  }

  const dateRangeForChallenge = {
    start: start,
    end: end,
    curr: new Date().getTime() / 1000,
  };

  /*----- Set Date Range of Interest -----*/

  // const dateRangeForChallenge = {
  //   start: Math.floor(
  //     new Date("2022-08-01T00:00:00.000-04:00").getTime() / 1000
  //   ),
  //   end: Math.floor(new Date("2022-12-01T00:00:00.000-04:00").getTime() / 1000),
  //   curr: new Date().getTime() / 1000,
  // };

  /*----- Authenticate -----*/

  const JWTsecret = process.env.SECRET;

  try {
    var { session_id, user_id, dbFound } = await verify({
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

  const userInfo = await Promise.all([
    ...following.data.map((e) => getUserData({ id: e.id })),
    getUserData({ id: user_id }),
  ]);

  const userWeightinKG = userInfo.map((user) => ({
    weight:
      user.weight === undefined
        ? 0
        : user.weight_unit === "imperial"
        ? user.weight / 2.20462
        : user.weight,
  }));

  /*----- Creat Function to Get Workout Summary List -----*/

  async function getWorkoutList({
    id,
    allData = [],
    currentPage = 0,
    morePagesAvailable = true,
  }) {
    if (!morePagesAvailable) {
      // end of data flagged, exit
      return allData;
    }

    const { data = [], page_count } = await fetch(
      `https://api.onepeloton.com/api/user/${id}/workouts?page=${currentPage}&limit=10&sort_by=-created`,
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

    // handle if no data is returned
    if (data.length > 0) {
      // check to see if challenge end date is older than current data set
      if (
        data[data.length - 1].created_at > dateRangeForChallenge.end &&
        page_count - 1 > currentPage
      ) {
        // if so go back for older data as there are more pages
        return getWorkoutList({
          id,
          allData: allData,
          currentPage: currentPage + 1,
          morePagesAvailable: true,
        });
      } else if (
        data[data.length - 1].created_at > dateRangeForChallenge.end &&
        page_count - 1 === currentPage
      ) {
        // challenge end is older than data set, but no more data is available
        // end of data
        return allData;
      }
    } else {
      // handle no data returned
      // end of data
      return allData;
    }

    // filter data for desired date range
    const filteredData = data.filter(
      (e) =>
        e.created_at > dateRangeForChallenge.start &&
        e.created_at < dateRangeForChallenge.end
    );

    // add data and keep going if more data exists
    return getWorkoutList({
      id,
      allData: allData.concat(filteredData),
      currentPage: currentPage + 1,
      morePagesAvailable:
        data[data.length - 1].created_at > dateRangeForChallenge.start &&
        currentPage < page_count - 1,
    });
  } // end of getWorkoutList

  /*----- Creat Function to Get Workout Details -----*/

  async function getWorkoutDetails(id) {
    // console.log("Reading workout details for ID ", id);
    return fetch(
      `https://api.onepeloton.com/api/workout/${id}/performance_graph`,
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

  // add workouts lists for all users
  // make all requests in parallel
  // add my own user data to the end of the array
  const followingWorkoutList = await Promise.all([
    ...following.data.map((e) => getWorkoutList({ id: e.id })),
    getWorkoutList({ id: user_id }),
  ]);

  /*----- Call Function to Get Workout Details -----*/

  // get workout details for all workout lists
  const allWorkoutDetails = await Promise.all(
    followingWorkoutList.map(
      async (personWorkoutList) =>
        await Promise.all(
          personWorkoutList.map((singleWorkout) =>
            getWorkoutDetails(singleWorkout.id)
          )
        )
    )
  );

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
    "output/kg",
    "distance",
  ];

  // summarize main data from different APIs
  const summaries = userInfo.map(({ username, id, image_url }, user_index) => ({
    username,
    id,
    image_url,
    allWorkoutDetails: allWorkoutDetails[user_index].map(
      (singleWorkout, workout_index) => ({
        average_summaries: singleWorkout.average_summaries,
        duration: followingWorkoutList[user_index][workout_index]
          .v2_total_video_watch_time_seconds
          ? Math.min(
              followingWorkoutList[user_index][workout_index]
                .v2_total_video_watch_time_seconds,
              singleWorkout.duration
            )
          : singleWorkout.duration,

        summaries: singleWorkout.summaries,
        fitness_discipline:
          followingWorkoutList[user_index][workout_index].fitness_discipline,
        created_at: followingWorkoutList[user_index][workout_index].created_at,
        id: followingWorkoutList[user_index][workout_index].id,
        name: followingWorkoutList[user_index][workout_index].name,
      })
    ),
  }));

  // report by discipline
  const reportByFitnessDiscipline = summaries.map((user, user_index) =>
    allFitnessDisciplines.reduce((userSummary, fitnessDiscipline) => {
      return (userSummary = [
        ...userSummary,
        {
          display_name: fitnessDiscipline.name,
          count: user.allWorkoutDetails.reduce((counter, singleWorkout) => {
            return singleWorkout.fitness_discipline === fitnessDiscipline.name
              ? counter + 1
              : counter;
          }, 0),
          minutes: user.allWorkoutDetails.reduce((counter, singleWorkout) => {
            return singleWorkout.fitness_discipline === fitnessDiscipline.name
              ? counter + Math.round(singleWorkout.duration / 60)
              : counter;
          }, 0),
          calories: user.allWorkoutDetails.reduce((counter, singleWorkout) => {
            return singleWorkout.fitness_discipline === fitnessDiscipline.name
              ? counter +
                  (singleWorkout.summaries.find(
                    (e) =>
                      e.display_name === "Total Calories" ||
                      e.display_name === "Calories"
                  )?.value ?? 0)
              : counter;
          }, 0),
          output: user.allWorkoutDetails.reduce((counter, singleWorkout) => {
            return singleWorkout.fitness_discipline === fitnessDiscipline.name
              ? counter +
                  (singleWorkout.summaries.find(
                    (e) => e.display_name === "Total Output"
                  )?.value ?? 0)
              : counter;
          }, 0),
          "output/kg":
            userWeightinKG[user_index].weight === 0
              ? 0
              : user.allWorkoutDetails.reduce((counter, singleWorkout) => {
                  return singleWorkout.fitness_discipline ===
                    fitnessDiscipline.name
                    ? counter +
                        (singleWorkout.summaries.find(
                          (e) => e.display_name === "Total Output"
                        )?.value ?? 0) /
                          userWeightinKG[user_index].weight
                    : counter;
                }, 0),
          distance: user.allWorkoutDetails.reduce((counter, singleWorkout) => {
            return singleWorkout.fitness_discipline === fitnessDiscipline.name
              ? counter +
                  Math.round(
                    (singleWorkout.summaries.find(
                      (e) => e.display_name === "Distance"
                    )?.value ?? 0) * 10
                  ) /
                    10
              : counter;
          }, 0),
        },
      ]);
    }, [])
  );

  // report totals with possible scale factors
  const reportByTotal = reportByFitnessDiscipline.map((user, user_index) =>
    allFitnessDisciplines[0].scaleFactor.map((e, scale_factor_index) => ({
      display_name: "total " + (scale_factor_index + 1),
      count: user.reduce(
        (count, fitnessDiscipline) => (count = count + fitnessDiscipline.count),
        0
      ),
      minutes: Math.round(
        user.reduce(
          (count, fitnessDiscipline, fitnessDiscipline_index) =>
            (count =
              count +
              fitnessDiscipline.minutes *
                allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                  scale_factor_index
                ]),
          0
        )
      ),
      calories: Math.round(
        user.reduce(
          (count, fitnessDiscipline, fitnessDiscipline_index) =>
            (count =
              count +
              fitnessDiscipline.calories *
                allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                  scale_factor_index
                ]),
          0
        )
      ),
      output: Math.round(
        user.reduce(
          (count, fitnessDiscipline, fitnessDiscipline_index) =>
            (count =
              count +
              fitnessDiscipline.output *
                allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                  scale_factor_index
                ]),
          0
        )
      ),
      "output/kg": Math.round(
        user.reduce(
          (count, fitnessDiscipline, fitnessDiscipline_index) =>
            (count =
              count +
              fitnessDiscipline["output/kg"] *
                allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                  scale_factor_index
                ]),
          0
        )
      ),
      // "output/kg":
      //   userInfo[user_index].weight === undefined
      //     ? 0
      //     : Math.round(
      //         user.reduce(
      //           (count, fitnessDiscipline, fitnessDiscipline_index) =>
      //             (count =
      //               userInfo[user_index].weight_unit === "imperial"
      //                 ? count +
      //                   (fitnessDiscipline.output *
      //                     allFitnessDisciplines[fitnessDiscipline_index]
      //                       .scaleFactor[scale_factor_index]) /
      //                     (userInfo[user_index].weight / 2.20462)
      //                 : count +
      //                   (fitnessDiscipline.output *
      //                     allFitnessDisciplines[fitnessDiscipline_index]
      //                       .scaleFactor[scale_factor_index]) /
      //                     userInfo[user_index].weight),
      //           0
      //         )
      //       ),
      distance: Math.round(
        user.reduce(
          (count, fitnessDiscipline, fitnessDiscipline_index) =>
            (count =
              count +
              fitnessDiscipline.distance *
                allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                  scale_factor_index
                ]),
          0
        )
      ),
    }))
  );

  // all activity list to display
  const activityList = summaries.map((user) => ({
    username: user.username,
    allWorkoutDetails:
      user.allWorkoutDetails.length > 0
        ? user.allWorkoutDetails.map((singleWorkout) => [
            {
              display_name: "Date",
              value: new Date(singleWorkout.created_at * 1000).toLocaleString(
                "en-US",
                {
                  // dateStyle: "short",
                  // timeStyle: "short",
                  // hourCycle: "h24",
                  month: "numeric",
                  day: "numeric",
                  timeZone: "America/New_York",
                }
              ),
              //.slice(0, 9)
            },
            {
              display_name: "Name",
              value: singleWorkout.name.replace(/workout/gi, ""),
            },
            {
              display_name: "Duration (min)",
              value: Math.round(singleWorkout.duration / 60),
            },
            {
              display_name: "Output (kJ)",
              value:
                singleWorkout.summaries.find(
                  (summary) => summary.display_name === "Total Output"
                )?.value ?? "-",
            },
            {
              display_name: "Distance (mi)",
              value:
                singleWorkout.summaries.find(
                  (summary) => summary.display_name === "Distance"
                )?.value ?? "-",
            },
            {
              display_name: "Calories (kcal)",
              value:
                singleWorkout.summaries.find(
                  (summary) =>
                    summary.display_name === "Total Calories" ||
                    summary.display_name === "Calories"
                )?.value ?? "-",
            },
          ])
        : [
            [
              {
                display_name: "Date",
                value: "",
              },
              {
                display_name: "Name",
                value: "",
              },
              {
                display_name: "Duration (min)",
                value: "",
              },
              {
                display_name: "Output (kJ)",
                value: "",
              },
              {
                display_name: "Distance (mi)",
                value: "",
              },
              {
                display_name: "Calories (kcal)",
                value: "",
              },
            ],
          ],
  }));

  const allData = {
    summaries,
    dateRangeForChallenge,
    allFitnessDisciplines,
    reportByFitnessDiscipline,
    reportByTotal,
    summaryCategories,
    activityList,
    userInfo,
    // followingWorkoutList,
    // allWorkoutDetails,
  };
  return {
    props: {
      allData,
    }, // will be passed to the page component as props
  };
}

export default function Home({
  allData: {
    summaries,
    dateRangeForChallenge,
    allFitnessDisciplines,
    reportByFitnessDiscipline,
    reportByTotal,
    summaryCategories,
    activityList,
    userInfo,
    // followingWorkoutList,
    // allWorkoutDetails,
  },
}) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
  });

  // console.log(reportByFitnessDiscipline);
  // console.log(reportByTotal);
  // console.log("activityList", activityList);
  console.log("userInfo", userInfo);

  console.log(userInfo[6].weight);
  console.log(userInfo[6].weight_unit);
  // weight_unit

  const timeZoneOffsetSec = new Date().getTimezoneOffset() * 60 * 1;
  const timeZoneName = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // calculate days elapsed / days remaining for the challenge
  const dateDelta = {
    start: Math.round(
      (dateRangeForChallenge.curr - dateRangeForChallenge.start) /
        (1 * 60 * 60 * 24)
    ),
    end: Math.round(
      (dateRangeForChallenge.end - dateRangeForChallenge.curr) /
        (1 * 60 * 60 * 24)
    ),
  };

  const summariesRef = useRef(summaries);
  const usersToDisplayRef = useRef(
    userInfo.map((user, user_index) => user_index)
  );

  const [displayUserToggle, setDisplayUserToggle] = useState(() =>
    userInfo.reduce(
      (summary, user, user_index) =>
        (summary = {
          ...summary,
          [user.username]: {
            user_index,
            status: true,
            username: user.username,
          },
        }),
      {}
    )
  );

  const reportByDeltaRef = useRef(
    usersToDisplayRef.current.reduce(
      (total, user_index) => {
        reportByTotal[user_index].map((scaleFactor, scale_factor_index) => {
          summaryCategories.map((category) => {
            if (
              reportByTotal[user_index][scale_factor_index][category] >
              total[scale_factor_index][category].value
            ) {
              total[scale_factor_index][category].delta =
                reportByTotal[user_index][scale_factor_index][category] -
                total[scale_factor_index][category].value;
              total[scale_factor_index][category].value =
                reportByTotal[user_index][scale_factor_index][category];
              total[scale_factor_index][category].leader =
                userInfo[user_index].username;
            } else if (
              total[scale_factor_index][category].value -
                reportByTotal[user_index][scale_factor_index][category] <
              total[scale_factor_index][category].delta
            ) {
              total[scale_factor_index][category].delta =
                total[scale_factor_index][category].value -
                reportByTotal[user_index][scale_factor_index][category];
            }
          });
        });
        return total;
      },
      reportByTotal[0].map((scaleFactor) =>
        summaryCategories.reduce(
          (obj, category) =>
            (obj = {
              ...obj,
              [category]: {
                value: 0,
                delta: 0,
                leader: null,
              },
            }),
          {}
        )
      )
    )
  );

  const handleUserGroupToggle = ({ status }) => {
    // update users to plot
    usersToDisplayRef.current = status
      ? userInfo.map((user, user_index) => user_index)
      : [];

    // update plot data
    dataRef.current = usersToDisplayRef.current.map((user_index) => ({
      username: userInfo[user_index].username,
      allWorkoutDetails: summaries[user_index].allWorkoutDetails.map(
        ({ created_at }, workout_index) => ({
          created_at: new Date(created_at * 1000),
          data: [
            {
              display_name: "Duration",
              value: totalMinutesRef.current[user_index][workout_index],
            },
            {
              display_name: "Total Output",
              value: totalOutputRef.current[user_index][workout_index],
            },
          ],
        })
      ),
    }));

    reportByDeltaRef.current = usersToDisplayRef.current.reduce(
      (total, user_index) => {
        reportByTotal[user_index].map((scaleFactor, scale_factor_index) => {
          summaryCategories.map((category) => {
            if (
              reportByTotal[user_index][scale_factor_index][category] >
              total[scale_factor_index][category].value
            ) {
              total[scale_factor_index][category].delta =
                reportByTotal[user_index][scale_factor_index][category] -
                total[scale_factor_index][category].value;
              total[scale_factor_index][category].value =
                reportByTotal[user_index][scale_factor_index][category];
              total[scale_factor_index][category].leader =
                userInfo[user_index].username;
            } else if (
              total[scale_factor_index][category].value -
                reportByTotal[user_index][scale_factor_index][category] <
              total[scale_factor_index][category].delta
            ) {
              total[scale_factor_index][category].delta =
                total[scale_factor_index][category].value -
                reportByTotal[user_index][scale_factor_index][category];
            }
          });
        });
        return total;
      },
      reportByTotal[0].map((scaleFactor) =>
        summaryCategories.reduce(
          (obj, category) =>
            (obj = {
              ...obj,
              [category]: {
                value: 0,
                delta: 0,
                leader: null,
              },
            }),
          {}
        )
      )
    );

    // update state
    setDisplayUserToggle(() =>
      userInfo.reduce(
        (summary, user, user_index) =>
          (summary = {
            ...summary,
            [user.username]: {
              user_index,
              status: status,
              username: user.username,
            },
          }),
        {}
      )
    );
  };

  const handleUserToggle = ({ status, username }) => {
    // update users to plot
    usersToDisplayRef.current = userInfo.reduce((filteredUsers, user) => {
      return (filteredUsers =
        user.username === username
          ? status
            ? [...filteredUsers, displayUserToggle[user.username].user_index]
            : filteredUsers
          : displayUserToggle[user.username].status
          ? [...filteredUsers, displayUserToggle[user.username].user_index]
          : filteredUsers);
    }, []);
    // update plot data
    dataRef.current = usersToDisplayRef.current.map((user_index) => ({
      username: userInfo[user_index].username,
      allWorkoutDetails: summaries[user_index].allWorkoutDetails.map(
        ({ created_at }, workout_index) => ({
          created_at: new Date(created_at * 1000),
          data: [
            {
              display_name: "Duration",
              value: totalMinutesRef.current[user_index][workout_index],
            },
            {
              display_name: "Total Output",
              value: totalOutputRef.current[user_index][workout_index],
            },
          ],
        })
      ),
    }));

    reportByDeltaRef.current = usersToDisplayRef.current.reduce(
      (total, user_index) => {
        reportByTotal[user_index].map((scaleFactor, scale_factor_index) => {
          summaryCategories.map((category) => {
            if (
              reportByTotal[user_index][scale_factor_index][category] >
              total[scale_factor_index][category].value
            ) {
              total[scale_factor_index][category].delta =
                reportByTotal[user_index][scale_factor_index][category] -
                total[scale_factor_index][category].value;
              total[scale_factor_index][category].value =
                reportByTotal[user_index][scale_factor_index][category];
              total[scale_factor_index][category].leader =
                userInfo[user_index].username;
            } else if (
              total[scale_factor_index][category].value -
                reportByTotal[user_index][scale_factor_index][category] <
              total[scale_factor_index][category].delta
            ) {
              total[scale_factor_index][category].delta =
                total[scale_factor_index][category].value -
                reportByTotal[user_index][scale_factor_index][category];
            }
          });
        });
        return total;
      },
      reportByTotal[0].map((scaleFactor) =>
        summaryCategories.reduce(
          (obj, category) =>
            (obj = {
              ...obj,
              [category]: {
                value: 0,
                delta: 0,
                leader: null,
              },
            }),
          {}
        )
      )
    );

    // update state
    setDisplayUserToggle((state) => ({
      ...state,
      [username]: { ...state[username], status },
    }));
  };
  // console.log(usersToDisplayRef.current);
  // console.log(displayUserToggle);

  const [lineChartData, setLineChartData] = useState(() => ({
    plot_key: 0, // duration // totalOutput
  }));
  const [barChartData, setBarChartData] = useState(() => ({
    plot_key: 3,
  }));
  const [activityListData, setActivityListData] = useState(() => ({
    plot_key: 0,
  }));
  const [summaryCategoriesTable, setSummaryCategoriesTable] = useState(() => ({
    plot_key: 1,
  }));
  const [totalScaleFactor, setTotalScaleFactor] = useState(() => ({
    plot_key: 2,
  }));

  const xAxisRef = useRef();
  const yAxisRef = useRef();
  const navRef = useRef();
  const rangeRef = useRef();

  const xAxisBarRef = useRef();
  const yAxisBarRef = useRef();

  const totalMinutesRef = useRef(
    summariesRef.current.map((user, user_index) => {
      let userRunningTotal = reportByTotal[user_index][0].minutes;
      const userRunningSum = user.allWorkoutDetails.map((singleWorkout) => {
        userRunningTotal =
          userRunningTotal - Math.round(singleWorkout.duration / 60);
        return userRunningTotal;
      });
      return userRunningSum;
    })
  );

  const totalOutputRef = useRef(
    summariesRef.current.map((user, user_index) => {
      // let userRunningTotal = workoutTotalSummary[user_index][0].value;
      // get the total value to subtract from (workouts are ordered newest to oldest)
      let userRunningTotal = reportByTotal[user_index][0].output;
      const userRunningSum = user.allWorkoutDetails.map((singleWorkout) => {
        const currValue =
          singleWorkout.summaries.find(
            (summary) => summary.display_name === "Total Output"
          )?.value ?? 0;
        userRunningTotal = userRunningTotal - currValue;
        return userRunningTotal;
      });
      return userRunningSum;
    })
  );

  const dataRef = useRef(
    usersToDisplayRef.current.map((user_index) => ({
      username: userInfo[user_index].username,
      allWorkoutDetails: summaries[user_index].allWorkoutDetails.map(
        ({ created_at }, workout_index) => ({
          created_at: new Date(created_at * 1000),
          data: [
            {
              display_name: "Duration",
              value: totalMinutesRef.current[user_index][workout_index],
            },
            {
              display_name: "Total Output",
              value: totalOutputRef.current[user_index][workout_index],
            },
          ],
        })
      ),
    }))
  );

  // the original data set will be filtered from to get the current data set
  const [originalData, setOriginalData] = useState(() => dataRef.current);

  // determing the range of data for all users
  const dateTotalRange = d3.extent(
    usersToDisplayRef.current
      .map((user_index) =>
        d3.extent(
          originalData[user_index].allWorkoutDetails,
          (d) => d.created_at
        )
      )
      .flat()
  );
  // total range of graph in milliseconds
  const totalTimeRangeMS =
    new Date(dateTotalRange[1]).getTime() - dateRangeForChallenge.start * 1000;

  const dateRangeRef = useRef({
    start: dateRangeForChallenge.start * 1000,
    end: new Date(dateTotalRange[1]).getTime(),
    startPercent: 0.0,
    endPercent: 1.0,
  });

  // function to format the dates for the date pickers
  const formatDate = (date) => new Date(date).toISOString().slice(0, 10);

  const userColorRef = useRef(
    userInfo.map((user) => stringToColor(user.username))
  );

  const margin = { top: 30, right: 50, bottom: 30, left: 50 };
  const width = 800 - margin.left - margin.right;
  const height = 500 - margin.top - margin.bottom;

  // ./pages/challenge_3.js
  // 719:9  Warning: The 'ratio' object makes the dependencies of useEffect Hook (at line 995) change on every render.
  // To fix this, wrap the initialization of 'ratio' in its own useMemo() Hook.  react-hooks/exhaustive-deps

  const navHeight = height * 0.2;
  const ratio = {
    left: margin.left / (width + margin.left + margin.right),
    right: margin.right / (width + margin.left + margin.right),
  };
  const navWidth = navRef.current?.clientWidth ?? 300;
  const min = navWidth * ratio.left;
  const totalWidth = navWidth - navWidth * ratio.right - min;
  const rangeWidth = rangeRef.current?.clientWidth ?? 300;
  const sliderEndWidthPixels = navWidth * 0.02;

  const [sliderState, setSliderState] = useState(() => ({
    // start: min,
    // width: totalWidth,
    start: 50,
    width: 250,
  }));

  const sliderRef = useRef({
    start: sliderState.start,
    width: sliderState.width,
    dragDirection: null,
  });
  const sliderEventRef = useRef({});

  const yValueRangeAllData = d3.extent(
    usersToDisplayRef.current
      .map((user_index) =>
        d3.extent(
          originalData[user_index].allWorkoutDetails,
          (d) => d.data[lineChartData.plot_key].value
        )
      )
      .flat()
  );
  const yValueRangeCurrData = d3.extent(
    dataRef.current
      .map((user) =>
        d3.extent(
          user.allWorkoutDetails,
          (d) => d.data[lineChartData.plot_key].value
        )
      )
      .flat()
  );

  // function to bound slider range
  const clamp = (n, min, max) => Math.max(Math.min(n, max), min);

  const updateSlider = ({ x, direction }) => {
    const dx = sliderEventRef.current.x ? x - sliderEventRef.current.x : 0;
    sliderEventRef.current.x = x;

    return (() => {
      switch (direction) {
        case "Left": {
          const currMin = min;
          const currMax =
            sliderRef.current.start +
            sliderRef.current.width -
            2 * sliderEndWidthPixels;

          // when dx is greater than min bounds, the width grows by dx when it should
          // grow by the actual change which is < dx
          const clampX = clamp(sliderRef.current.start + dx, currMin, currMax);
          if (clampX > currMin && clampX < currMax) {
            setSliderState(() => ({
              start: clamp(sliderRef.current.start + dx, currMin, currMax),
              width: sliderRef.current.width - dx,
            }));
          }
          sliderRef.current.start = sliderState.start;
          sliderRef.current.width = sliderState.width;

          const startPercent = (sliderState.start - min) / totalWidth;
          const start = Math.round(
            dateRangeForChallenge.start * 1000 + totalTimeRangeMS * startPercent
          );

          dateRangeRef.current.start = start;
          dateRangeRef.current.startPercent = startPercent;

          // not needed if the resizing problem is fixed
          if (sliderState.start < min) {
            setSliderState((state) => ({
              ...state,
              start: min,
            }));
          }
          break;
        }
        case "Right": {
          const currMin = sliderState.start + 2 * sliderEndWidthPixels;
          const currMax = min + totalWidth;

          const clampX = clamp(
            sliderState.start + sliderRef.current.width + dx,
            currMin,
            currMax
          );
          if (clampX > currMin && clampX < currMax) {
            setSliderState((state) => ({
              ...state,
              width: clamp(
                sliderRef.current.width + dx,
                0,
                totalWidth - sliderState.start + min
              ),
            }));
          }
          sliderRef.current.width = sliderState.width;

          const endPercent =
            (sliderState.start + sliderState.width - min) / totalWidth;
          const end = Math.round(
            dateRangeForChallenge.start * 1000 + totalTimeRangeMS * endPercent
          );

          dateRangeRef.current.end = end;
          dateRangeRef.current.endPercent = endPercent;

          // not needed if the resizing problem is fixed
          if (sliderState.width > min + totalWidth) {
            setSliderState((state) => ({
              ...state,
              width: totalWidth - sliderState.start + min,
            }));
          }
          break;
        }

        case "Range": {
          if (!sliderRef.current.dragDirection) {
            break;
          }
          const currMin = min;
          const currMax = min + totalWidth;

          if (
            sliderRef.current.start + dx >= currMin &&
            sliderRef.current.start + sliderRef.current.width <= currMax
          ) {
            setSliderState(() => ({
              start: clamp(
                sliderRef.current.start + dx,
                currMin,
                totalWidth - sliderRef.current.width + min
              ),
              width: sliderRef.current.width,
            }));
          }
          sliderRef.current.start = sliderState.start;
          sliderRef.current.width = sliderState.width;

          const startPercent = (sliderState.start - min) / totalWidth;
          const start = Math.round(
            dateRangeForChallenge.start * 1000 + totalTimeRangeMS * startPercent
          );

          const endPercent =
            (sliderState.start + sliderState.width - min) / totalWidth;
          const end = Math.round(
            dateRangeForChallenge.start * 1000 + totalTimeRangeMS * endPercent
          );

          dateRangeRef.current.start = start;
          dateRangeRef.current.startPercent = startPercent;
          dateRangeRef.current.end = end;
          dateRangeRef.current.endPercent = endPercent;

          break;
        }
        default:
      }
    })();
  };

  // setup d3 charts
  let xScale = d3
    .scaleTime()
    .domain(d3.extent([dateRangeRef.current.start, dateRangeRef.current.end]))
    .range([0, width]);
  let yScale = d3.scaleLinear().domain(yValueRangeCurrData).range([height, 0]);
  let xScaleNav = d3
    .scaleTime()
    .domain(d3.extent(dateTotalRange))
    .range([0, width]);

  let yScaleNav = d3
    .scaleLinear()
    .domain([0, d3.max(yValueRangeAllData)])
    .range([navHeight, 0.0]);

  let line = d3
    .line()
    .x((d) => xScale(d.created_at))
    .y((d) => yScale(d.data[lineChartData.plot_key].value));
  let navLine = d3
    .line()
    .x((d) => xScaleNav(d.created_at))
    .y((d) => yScaleNav(d.data[lineChartData.plot_key].value));

  useEffect(() => {
    if (xAxisRef.current) {
      let xAxis = d3.axisBottom().scale(xScale);
      d3.select(xAxisRef.current).call(xAxis);
    }

    if (yAxisRef.current) {
      let yAxis = d3.axisLeft().scale(yScale);
      d3.select(yAxisRef.current).call(yAxis);
    }
  }, [xScale, yScale]);

  // d3 bar chart
  const barChartYMax = Math.max(
    ...reportByTotal.map((user, user_index) =>
      usersToDisplayRef.current.find(
        (usersToDisplay) => usersToDisplay === user_index
      ) !== undefined
        ? user[totalScaleFactor.plot_key][
            summaryCategories[barChartData.plot_key]
          ]
        : 0
    )
  );

  const marginBar = { top: 20, right: 15, bottom: 40, left: 45 };
  const widthBar = 350 - marginBar.left - marginBar.right;
  const heightBar = 250 - marginBar.top - marginBar.bottom;
  let xScaleBar = d3
    .scaleBand()
    .domain(
      usersToDisplayRef.current.map(
        (user_index) => userInfo[user_index].username
      )
    )
    .range([0, widthBar]);
  let yScaleBar = d3
    .scaleLinear()
    .domain([0, barChartYMax])
    .range([heightBar, 0]);

  useEffect(() => {
    if (xAxisBarRef.current) {
      let xAxisBar = d3.axisBottom().scale(xScaleBar);
      d3.select(xAxisBarRef.current)
        .call(xAxisBar)
        .selectAll("text")
        .attr("transform", "translate(0,5)rotate(-10)")
        .style("text-anchor", "middle")
        .style("font-size", 7);
    }

    if (yAxisBarRef.current) {
      let yAxisBar = d3.axisLeft().scale(yScaleBar);
      d3.select(yAxisBarRef.current).call(yAxisBar);
    }
  }, [xScaleBar, yScaleBar]);

  useEffect(() => {
    dataRef.current = usersToDisplayRef.current.map((user_index) => ({
      username: originalData[user_index].username,
      allWorkoutDetails: originalData[user_index].allWorkoutDetails.filter(
        (date) =>
          date.created_at.getTime() >= dateRangeRef.current.start &&
          date.created_at.getTime() <= dateRangeRef.current.end
      ),
    }));
  });

  useEffect(() => {
    function handleResize() {
      const navWidth = navRef.current?.clientWidth ?? 0;
      const min = navWidth * ratio.left;
      const totalWidth = navWidth - navWidth * ratio.right - min;

      setSliderState(() => ({
        start: min,
        width: totalWidth,
      }));
    }

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, [ratio]);

  return (
    <div>
      <Head>
        <title>User Challenge</title>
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
        <p
          css={css`
            font-style: italic;
            font-size: min(5vw, 20px);
            padding: 20px;
          `}
        >
          The friends that you are following will automatically be added here.
          You can remove any individual from the summary via the toggle below.
          Set a competition date range and may the best competitor win!
        </p>
        <div>
          <Link href="/app/set_challenge_dates">
            <a
              css={css`
                font-size: min(3vw, 16px);
              `}
            >
              Edit Challenge Dates
            </a>
          </Link>
        </div>
        <div
          css={css`
            & > p {
              margin: 10px;
            }
          `}
        >
          <p
            css={css`
              font-size: min(3vw, 16px);
            `}
          >
            {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                // timeStyle: "short",
                // hourCycle: "h12",
                timeZone: timeZoneName,
              }
            )}{" "}
            to{" "}
            {new Date(dateRangeForChallenge.end * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                // timeStyle: "short",
                // hourCycle: "h12",
                timeZone: timeZoneName,
              }
            )}
          </p>
          <p
            css={css`
              font-size: min(4vw, 20px);
            `}
          >
            <b>
              {dateDelta.start} days elapsed |{" "}
              {dateDelta.end < 0
                ? `ended ${Math.abs(dateDelta.end)} days ago`
                : `${dateDelta.end} days remaining`}
            </b>
          </p>

          <p
            css={css`
              font-size: min(2.5vw, 12px);
            `}
          >
            Last Updated:{" "}
            {new Date(dateRangeForChallenge.curr * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                timeStyle: "short",
                hourCycle: "h12",
                timeZone: timeZoneName,
              }
            )}
          </p>
        </div>

        <div
          css={css`
            border: solid;
            border-radius: 15px;
            padding: 10px;
            margin: 10px;
            font-size: min(4vw, 16px);
          `}
        >
          <label>Select Users to Display</label>
          <form>
            <div
              css={css`
                & > input {
                  appearance: none;
                  background-color: transparent;
                  border: 2px solid #1a1a1a;
                  border-radius: 15px;
                  box-sizing: border-box;
                  color: #3b3b3b;
                  cursor: pointer;
                  display: inline-block;
                  font-family: Roobert, -apple-system, BlinkMacSystemFont,
                    "Segoe UI", Helvetica, Arial, sans-serif,
                    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
                  font-size: min(2.3vw, 16px);
                  font-weight: 600;
                  line-height: normal;
                  margin: 5px;
                  min-height: min(6vw, 30px);
                  min-width: 0;
                  outline: none;
                  padding: min(1vw, 10px);
                  text-align: center;
                  text-decoration: none;
                  transition: all 300ms cubic-bezier(0.23, 1, 0.32, 1);
                  user-select: none;
                  -webkit-user-select: none;
                  touch-action: manipulation;
                  will-change: transform;
                  :hover {
                    color: #fff;
                    background-color: #1a1a1a;
                    box-shadow: rgba(0, 0, 0, 0.25) 0 8px 15px;
                    transform: translateY(-2px);
                  }
                  :active {
                    box-shadow: none;
                    transform: translateY(0);
                  }
                }
              `}
            >
              <input
                type="button"
                value="Unselect All"
                onClick={(event) =>
                  handleUserGroupToggle({
                    status: false,
                  })
                }
              ></input>
              <input
                type="button"
                value="Select All"
                onClick={(event) =>
                  handleUserGroupToggle({
                    status: true,
                  })
                }
              ></input>
            </div>
            {userInfo.map((user, user_index) => (
              <div
                key={user.username}
                css={css`
                  & > label > input {
                    display: inline-block;
                    vertical-align: middle;
                    margin: 2px;
                    width: 1.5rem;
                    height: 1.5rem;
                    color: dodgerblue;
                    vertical-align: middle;
                    -webkit-appearance: none;
                    background: none;
                    border: 0;
                    outline: 0;
                    flex-grow: 0;
                    border-radius: 50%;
                    background-color: #ffffff;
                    transition: background 300ms;
                    cursor: pointer;
                    ::before {
                      content: "";
                      color: transparent;
                      display: block;
                      width: inherit;
                      height: inherit;
                      border-radius: inherit;
                      border: 0;
                      background-color: transparent;
                      background-size: contain;
                      box-shadow: inset 0 0 0 1px #ccd3d8;
                    }
                    :checked {
                      background-color: currentcolor;
                    }
                    :checked::before {
                      box-shadow: none;
                      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E %3Cpath d='M15.88 8.29L10 14.17l-1.88-1.88a.996.996 0 1 0-1.41 1.41l2.59 2.59c.39.39 1.02.39 1.41 0L17.3 9.7a.996.996 0 0 0 0-1.41c-.39-.39-1.03-.39-1.42 0z' fill='%23fff'/%3E %3C/svg%3E");
                    }
                  }
                  & > label > div {
                    display: inline-block;
                    vertical-align: middle;
                    margin: auto 0 auto 10px;
                    & > * {
                      position: relative;
                      margin: auto;
                    }
                  }
                `}
              >
                <label>
                  <input
                    id={user.username}
                    type="checkbox"
                    checked={displayUserToggle[user.username].status}
                    onChange={(event) =>
                      handleUserToggle({
                        status: event.target.checked,
                        username: user.username,
                      })
                    }
                  ></input>
                  {user.username}
                  <div>
                    <Image
                      src={user.image_url}
                      alt={user.username}
                      width={35}
                      height={35}
                      margin={10}
                    />
                  </div>
                </label>
              </div>
            ))}
          </form>
        </div>

        <div>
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
                & > tbody > tr > td {
                  padding: 8px;
                }
                & > :is(thead, tbody) tr:nth-of-type(2n) {
                  background-color: rgba(0, 0, 0, 0.08);
                }
              `}
            >
              <caption
                css={css`
                  padding: 10px;
                `}
              >
                <b>Challenge Deltas / Leaders</b>
              </caption>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Delta</th>
                  <th>Leader</th>
                </tr>
              </thead>
              <tbody>
                {summaryCategories.map((category) => (
                  <tr key={category}>
                    <td>{category}</td>
                    <td>
                      {
                        reportByDeltaRef.current[totalScaleFactor.plot_key][
                          category
                        ].delta
                      }
                    </td>
                    <td>
                      {
                        reportByDeltaRef.current[totalScaleFactor.plot_key][
                          category
                        ].leader
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div
          css={css`
            margin: 30px 0 5px 0;
          `}
        >
          {summaryCategories.map((category, index) => (
            <button
              css={css`
                appearance: none;
                background-color: ${barChartData.plot_key === index
                  ? `#1a1a1a`
                  : `transparent`};
                border: 2px solid #1a1a1a;
                border-radius: 15px;
                box-sizing: border-box;
                color: ${barChartData.plot_key === index ? `#fff` : `#3b3b3b`};
                cursor: pointer;
                display: inline-block;
                font-family: Roobert, -apple-system, BlinkMacSystemFont,
                  "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji",
                  "Segoe UI Emoji", "Segoe UI Symbol";
                font-size: min(2.3vw, 16px);
                font-weight: 600;
                line-height: normal;
                margin: 0;
                min-height: min(6vw, 30px);
                min-width: 0;
                outline: none;
                padding: min(1vw, 10px);
                text-align: center;
                text-decoration: none;
                transition: all 300ms cubic-bezier(0.23, 1, 0.32, 1);
                user-select: none;
                -webkit-user-select: none;
                touch-action: manipulation;
                will-change: transform;
                transform: ${barChartData.plot_key === index
                  ? `translateY(-2px)`
                  : `translateY(0)`};
                :hover {
                  color: #fff;
                  background-color: #1a1a1a;
                  box-shadow: rgba(0, 0, 0, 0.25) 0 8px 15px;
                  transform: translateY(-2px);
                }
                :active {
                  box-shadow: none;
                  transform: translateY(0);
                }
              `}
              key={category}
              onClick={(event) => {
                setBarChartData(() => ({
                  plot_key: index,
                }));
              }}
            >
              {category}
            </button>
          ))}
        </div>
        <div
          css={css`
            margin: 0 0 20px 0;
            width: min(800px, 95%);
          `}
        >
          <figure>
            <p
              css={css`
                margin: 0;
                font-size: min(6vw, 30px);
              `}
            >
              {capitalizeFirstLetter(summaryCategories[barChartData.plot_key])}{" "}
              Summary
            </p>
            <svg
              viewBox={`0 0 ${widthBar + marginBar.left + marginBar.right} ${
                heightBar + marginBar.top + marginBar.bottom
              }`}
            >
              {/* <g transform={`translate(${marginBar.left}, ${marginBar.top})`}>
                    <text
                      x={widthBar / 2}
                      y={marginBar.top}
                      text-textAnchor="middle"
                      style={{ color: userColor[0] }}
                    >
                      Title
                    </text>
                  </g> */}
              <g transform={`translate(${marginBar.left}, ${marginBar.top})`}>
                {usersToDisplayRef.current.map((user_index) => (
                  <rect
                    key={user_index}
                    x={xScaleBar(userInfo[user_index].username)}
                    y={yScaleBar(
                      reportByTotal[user_index][totalScaleFactor.plot_key][
                        summaryCategories[barChartData.plot_key]
                      ]
                    )}
                    height={yScaleBar(
                      barChartYMax -
                        reportByTotal[user_index][totalScaleFactor.plot_key][
                          summaryCategories[barChartData.plot_key]
                        ]
                    )}
                    width={xScaleBar.bandwidth()}
                    fill={userColorRef.current[user_index]}
                  ></rect>
                ))}
                {usersToDisplayRef.current.map((user_index) => (
                  <text
                    key={user_index}
                    className="label"
                    textAnchor="middle"
                    x={
                      xScaleBar(userInfo[user_index].username) +
                      xScaleBar.bandwidth() / 2
                    }
                    y={yScaleBar(
                      reportByTotal[user_index][totalScaleFactor.plot_key][
                        summaryCategories[barChartData.plot_key]
                      ] +
                        0.025 * barChartYMax
                    )}
                  >
                    {Math.round(
                      reportByTotal[user_index][totalScaleFactor.plot_key][
                        summaryCategories[barChartData.plot_key]
                      ]
                    )}
                  </text>
                ))}
              </g>
              <g
                ref={xAxisBarRef}
                transform={`translate(${marginBar.left}, ${
                  heightBar + marginBar.top
                })`}
              />
              <g
                ref={yAxisBarRef}
                transform={`translate(${marginBar.left}, ${marginBar.top})`}
              />
            </svg>
          </figure>
        </div>

        <div>
          <div>
            {summaryCategories.map((category, index) => (
              <button
                css={css`
                  appearance: none;
                  background-color: ${summaryCategoriesTable.plot_key === index
                    ? `#1a1a1a`
                    : `transparent`};
                  border: 2px solid #1a1a1a;
                  border-radius: 15px;
                  box-sizing: border-box;
                  color: ${summaryCategoriesTable.plot_key === index
                    ? `#fff`
                    : `#3b3b3b`};
                  cursor: pointer;
                  display: inline-block;
                  font-family: Roobert, -apple-system, BlinkMacSystemFont,
                    "Segoe UI", Helvetica, Arial, sans-serif,
                    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
                  font-size: min(2.3vw, 16px);
                  font-weight: 600;
                  line-height: normal;
                  margin: 0;
                  min-height: min(6vw, 30px);
                  min-width: 0;
                  outline: none;
                  padding: min(1vw, 10px);
                  text-align: center;
                  text-decoration: none;
                  transition: all 300ms cubic-bezier(0.23, 1, 0.32, 1);
                  user-select: none;
                  -webkit-user-select: none;
                  touch-action: manipulation;
                  will-change: transform;
                  transform: ${summaryCategoriesTable.plot_key === index
                    ? `translateY(-2px)`
                    : `translateY(0)`};
                  :hover {
                    color: #fff;
                    background-color: #1a1a1a;
                    box-shadow: rgba(0, 0, 0, 0.25) 0 8px 15px;
                    transform: translateY(-2px);
                  }
                  :active {
                    box-shadow: none;
                    transform: translateY(0);
                  }
                `}
                key={category}
                onClick={(event) => {
                  setSummaryCategoriesTable(() => ({
                    plot_key: index,
                  }));
                }}
              >
                {category}
              </button>
            ))}
          </div>
          <div>
            {allFitnessDisciplines[0].scaleFactor.map((scaleFactor, index) => (
              <button
                css={css`
                  appearance: none;
                  background-color: ${totalScaleFactor.plot_key === index
                    ? `#1a1a1a`
                    : `transparent`};
                  border: 2px solid #1a1a1a;
                  border-radius: 15px;
                  box-sizing: border-box;
                  color: ${totalScaleFactor.plot_key === index
                    ? `#fff`
                    : `#3b3b3b`};
                  cursor: pointer;
                  display: inline-block;
                  font-family: Roobert, -apple-system, BlinkMacSystemFont,
                    "Segoe UI", Helvetica, Arial, sans-serif,
                    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
                  font-size: min(2.3vw, 16px);
                  font-weight: 600;
                  line-height: normal;
                  margin: 0;
                  min-height: min(6vw, 30px);
                  min-width: 0;
                  outline: none;
                  padding: min(1vw, 10px);
                  text-align: center;
                  text-decoration: none;
                  transition: all 300ms cubic-bezier(0.23, 1, 0.32, 1);
                  user-select: none;
                  -webkit-user-select: none;
                  touch-action: manipulation;
                  will-change: transform;
                  transform: ${totalScaleFactor.plot_key === index
                    ? `translateY(-2px)`
                    : `translateY(0)`};
                  :hover {
                    color: #fff;
                    background-color: #1a1a1a;
                    box-shadow: rgba(0, 0, 0, 0.25) 0 8px 15px;
                    transform: translateY(-2px);
                  }
                  :active {
                    box-shadow: none;
                    transform: translateY(0);
                  }
                `}
                key={index}
                onClick={(event) => {
                  setTotalScaleFactor(() => ({
                    plot_key: index,
                  }));
                }}
              >
                scale factor {index + 1}
              </button>
            ))}
          </div>
          <div>
            <table
              css={css`
                display: block;
                font-size: min(16px, 2.3vw);
                border: solid;
                border-radius: 15px;
                border-width: 2px;
                padding: 2px;
                width: min(90vw, 600px);
                margin: 10px auto;
                overflow: auto;
                & > :is(thead, tbody) tr:nth-of-type(2n) {
                  background-color: rgba(0, 0, 0, 0.08);
                }
                & > thead tr th {
                  padding: 5px;
                }
                & > tbody tr td {
                  padding: 5px;
                }
              `}
            >
              <caption
                css={css`
                  font-size: min(16px, 2.3vw);
                  margin: 10px;
                `}
              >
                Total{" "}
                {capitalizeFirstLetter(
                  summaryCategories[summaryCategoriesTable.plot_key]
                )}{" "}
                by Discipline (Since{" "}
                {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
                  "en-US",
                  {
                    dateStyle: "long",
                    // timeStyle: "short",
                    hourCycle: "h12",
                    timeZone: timeZoneName,
                  }
                )}
                )
              </caption>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Factor</th>
                  {usersToDisplayRef.current.map((user_index) => (
                    <th key={userInfo[user_index].username}>
                      {userInfo[user_index].username}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allFitnessDisciplines.map(
                  (fitnessDiscipline, index_fitnessDiscipline) => (
                    <tr key={index_fitnessDiscipline}>
                      <td>{fitnessDiscipline.name}</td>
                      <td>
                        {fitnessDiscipline.scaleFactor[
                          totalScaleFactor.plot_key
                        ] * 100}
                        %
                      </td>
                      {usersToDisplayRef.current.map((user_index) => (
                        <td key={index_fitnessDiscipline + "-" + user_index}>
                          {Math.round(
                            reportByFitnessDiscipline[user_index][
                              index_fitnessDiscipline
                            ][
                              summaryCategories[summaryCategoriesTable.plot_key]
                            ]
                          )}
                        </td>
                      ))}
                    </tr>
                  )
                )}

                <tr>
                  <td>Total</td>
                  <td>-</td>
                  {usersToDisplayRef.current.map((user_index) => (
                    <td key={user_index}>
                      {Math.round(
                        reportByTotal[user_index][totalScaleFactor.plot_key][
                          summaryCategories[summaryCategoriesTable.plot_key]
                        ]
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* <div>
          <button
            className={
              lineChartData.plot_key === 0
                ? styles.buttonDarkSelected
                : styles.buttonDark
            }
            onClick={(event) => {
              setLineChartData(() => ({
                plot_key: 0,
              }));
            }}
          >
            Total Minutes
          </button>
          <button
            className={
              lineChartData.plot_key === 1
                ? styles.buttonDarkSelected
                : styles.buttonDark
            }
            onClick={(event) => {
              setLineChartData(() => ({
                plot_key: 1,
              }));
            }}
          >
            Total Output
          </button>
        </div>
        <p >
          {lineChartData.plot_key >= 1
            ? "Total Output Over Time"
            : "Total Minutes Over Time"}
        </p>
        <table>
          <tbody>
            <tr>
              {usersToDisplayRef.current.map((index_user) => (
                <td
                  key={index_user}
                  style={{ color: userColorRef.current[index_user] }}
                >
                  &nbsp;<b>{userInfo[index_user].username}</b>&nbsp;
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        <div >
          <figure
            onMouseMove={(event) => {
              const x = event.clientX;
              updateSlider({
                x,
                direction: sliderRef.current.dragDirection,
              });
            }}
            onTouchMove={(event) => {
              // console.log(event);
              const x = event.touches[0].clientX;
              updateSlider({
                x,
                direction: sliderRef.current.dragDirection,
              });
            }}
            onMouseUp={(event) => {
              sliderRef.current.dragDirection = null;
              sliderEventRef.current.x = null;
            }}
            onTouchEnd={(event) => {
              sliderRef.current.dragDirection = null;
              sliderEventRef.current.x = null;
            }}
          >
            <svg
              viewBox={`0 0 ${width + margin.left + margin.right} ${
                height + margin.top + margin.bottom
              }`}
            >
              <g transform={`translate(${margin.left}, ${margin.top})`}>
                {dataRef.current.map((user, index_user) => (
                  <path
                    key={user.username}
                    d={line(user.allWorkoutDetails)}
                    stroke={
                      userColorRef.current[
                        usersToDisplayRef.current[index_user]
                      ]
                    }
                    strokeWidth="4"
                    fill="none"
                  />
                ))}
              </g>
              <g
                ref={xAxisRef}
                transform={`translate(${margin.left}, ${
                  height + margin.bottom
                })`}
              />
              <g
                ref={yAxisRef}
                transform={`translate(${margin.left}, ${margin.top})`}
              />
            </svg>
            <nav >
              <svg
                ref={navRef}
                viewBox={`0 0 ${
                  width + margin.left + margin.right
                } ${navHeight}`}
              >
                <g transform={`translate(${margin.left}, 0)`}>
                  {usersToDisplayRef.current.map((user_index) => (
                    <path
                      key={user_index}
                      d={navLine(originalData[user_index].allWorkoutDetails)}
                      stroke={userColorRef.current[user_index]}
                      strokeWidth="2"
                      fill="none"
                    />
                  ))}
                </g>
              </svg>
              <button
                ref={rangeRef}
                style={{
                  transform: `translateX(${sliderState.start}px)`,
                  width: `${sliderState.width}px`,
                }}
                onMouseDown={(event) => {
                  const x = event.clientX;
                  sliderRef.current.dragDirection = "Range";
                  updateSlider({
                    x,
                    direction: sliderRef.current.dragDirection,
                  });
                }}
                onTouchStart={(event) => {
                  const x = event.touches[0].clientX;
                  sliderRef.current.dragDirection = "Range";
                  updateSlider({
                    x,
                    direction: sliderRef.current.dragDirection,
                  });
                }}
              >
                <span
                  onMouseDown={(event) => {
                    event.stopPropagation();
                    const x = event.clientX;
                    sliderRef.current.dragDirection = "Left";
                    updateSlider({
                      x,
                      direction: sliderRef.current.dragDirection,
                    });
                  }}
                  onTouchStart={(event) => {
                    event.stopPropagation();
                    const x = event.touches[0].clientX;
                    sliderRef.current.dragDirection = "Left";
                    updateSlider({
                      x,
                      direction: sliderRef.current.dragDirection,
                    });
                  }}
                />
                <span
                  onMouseDown={(event) => {
                    event.stopPropagation();
                    const x = event.clientX;
                    sliderRef.current.dragDirection = "Right";
                    updateSlider({
                      x,
                      direction: sliderRef.current.dragDirection,
                    });
                  }}
                  onTouchStart={(event) => {
                    event.stopPropagation();
                    const x = event.touches[0].clientX;
                    sliderRef.current.dragDirection = "Right";
                    updateSlider({
                      x,
                      direction: sliderRef.current.dragDirection,
                    });
                  }}
                />
              </button>
            </nav>
          </figure>
          <div >
            <label>
              Start Date:&nbsp;
              <input
                type="date"
                max={formatDate(dateRangeRef.current.end)}
                value={formatDate(dateRangeRef.current.start)}
                onChange={(event) => {
                  dateRangeRef.current.start = new Date(
                    event.target.value
                  ).getTime();
                  const startPercent =
                    (dateRangeRef.current.start -
                      dateRangeForChallenge.start * 1000) /
                    totalTimeRangeMS;
                  const endPercent =
                    (dateRangeRef.current.end -
                      dateRangeForChallenge.start * 1000) /
                    totalTimeRangeMS;
                  setSliderState((state) => ({
                    ...state,
                    start: startPercent * totalWidth + min,
                    width: (endPercent - startPercent) * totalWidth + min,
                  }));
                }}
              />
            </label>
            
            <label>
              End Date:&nbsp;
              <input
                type="date"
                min={formatDate(dateRangeRef.current.start)}
                value={formatDate(dateRangeRef.current.end)}
                onChange={(event) => {
                  dateRangeRef.current.end = new Date(
                    event.target.value
                  ).getTime();
                  const startPercent =
                    (dateRangeRef.current.start -
                      dateRangeForChallenge.start * 1000) /
                    totalTimeRangeMS;
                  const endPercent =
                    (dateRangeRef.current.end -
                      dateRangeForChallenge.start * 1000) /
                    totalTimeRangeMS;
                  setSliderState((state) => ({
                    ...state,
                    start: startPercent * totalWidth + min,
                    width: (endPercent - startPercent) * totalWidth + min,
                  }));
                }}
              />
            </label>
          </div>
        </div> */}

        <div>
          <p>
            Listing of all Activities (Since{" "}
            {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                // timeStyle: "short",
                hourCycle: "h12",
                timeZone: timeZoneName,
              }
            )}
            )
          </p>
          <div>
            {summariesRef.current.map((user, user_index) => (
              <button
                css={css`
                  appearance: none;
                  background-color: ${activityListData.plot_key === user_index
                    ? `#1a1a1a`
                    : `transparent`};
                  border: 2px solid #1a1a1a;
                  border-radius: 15px;
                  box-sizing: border-box;
                  color: ${activityListData.plot_key === user_index
                    ? `#fff`
                    : `#3b3b3b`};
                  cursor: pointer;
                  display: inline-block;
                  font-family: Roobert, -apple-system, BlinkMacSystemFont,
                    "Segoe UI", Helvetica, Arial, sans-serif,
                    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
                  font-size: min(2.3vw, 16px);
                  font-weight: 600;
                  line-height: normal;
                  margin: 0;
                  min-height: min(6vw, 30px);
                  min-width: 0;
                  outline: none;
                  padding: min(1vw, 10px);
                  text-align: center;
                  text-decoration: none;
                  transition: all 300ms cubic-bezier(0.23, 1, 0.32, 1);
                  user-select: none;
                  -webkit-user-select: none;
                  touch-action: manipulation;
                  will-change: transform;
                  transform: ${activityListData.plot_key === user_index
                    ? `translateY(-2px)`
                    : `translateY(0)`};
                  :hover {
                    color: #fff;
                    background-color: #1a1a1a;
                    box-shadow: rgba(0, 0, 0, 0.25) 0 8px 15px;
                    transform: translateY(-2px);
                  }
                  :active {
                    box-shadow: none;
                    transform: translateY(0);
                  }
                `}
                key={user.username}
                onClick={(event) => {
                  setActivityListData(() => ({
                    plot_key: user_index,
                  }));
                }}
              >
                {user.username}
              </button>
            ))}
          </div>
          <div>
            <table
              css={css`
                display: block;
                font-size: min(16px, 2.3vw);
                border: solid;
                border-radius: 15px;
                border-width: 2px;
                padding: 2px;
                width: min(90vw, 600px);
                margin: 10px auto;
                overflow: auto;
                & > :is(thead, tbody) tr:nth-of-type(2n) {
                  background-color: rgba(0, 0, 0, 0.08);
                }
                & > thead tr th {
                  padding: 5px;
                }
                & > tbody tr td {
                  padding: 5px;
                }
              `}
            >
              <thead>
                <tr>
                  <th
                    colSpan={activityList[0].allWorkoutDetails[0].length}
                    key={activityList[activityListData.plot_key].username}
                  >
                    {activityList[activityListData.plot_key].username}
                  </th>
                </tr>
                <tr>
                  {activityList[
                    activityListData.plot_key
                  ].allWorkoutDetails[0]?.map((e, index) => (
                    <th key={index} colSpan={1}>
                      {e.display_name ?? "0"}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activityList[activityListData.plot_key].allWorkoutDetails.map(
                  (singleWorkout, index1) => (
                    <tr key={index1}>
                      {singleWorkout.map((e, index2) => (
                        <td key={index2}>{e.value ?? "0"}</td>
                      ))}
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
