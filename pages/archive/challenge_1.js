import Head from "next/head";
import Image from "next/image";
import styles from "../../styles/Home.module.css";
import * as d3 from "d3";
import React, { useRef, useState, useEffect } from "react";
import crypto from "crypto";
import Link from "next/link";
import TagManager from "react-gtm-module";

export async function getServerSideProps(context) {
  /*----- Set Date Range of Interest -----*/

  const dateRangeForChallenge = {
    start: Math.floor(
      new Date("2022-07-01T00:00:00.000-04:00").getTime() / 1000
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

    // console.log("Reading curr page:", currentPage, " for ID ", id);
    const { data = [], page_count } = await fetch(
      `https://api.onepeloton.com/api/user/${id}/workouts?page=${currentPage}&limit=40&sort_by=-created`,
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

  const allFitnessDisciplines = [
    "cycling",
    "bike_bootcamp",
    "strength",
    "running",
    "yoga",
    "stretching",
    "walking",
    "meditation",
  ];

  const fitnessDisciplineReport = followingWorkoutList.map((person) => {
    const summary = allFitnessDisciplines.map((fitnessDiscipline) => {
      let counter = person.reduce(
        (counter, { fitness_discipline }) =>
          fitness_discipline === fitnessDiscipline ? (counter += 1) : counter,
        0
      );
      return { display_name: fitnessDiscipline, value: counter };
    });
    summary.unshift({
      display_name: "total",
      value: person.length,
    });
    return summary;
  });

  const summaries = userInfo.map(({ username, id }, index1) => ({
    username,
    id,
    fitnessDisciplineReport: fitnessDisciplineReport[index1],
    allWorkoutDetails: allWorkoutDetails[index1].map(
      (singleWorkout, index2) => ({
        average_summaries: singleWorkout.average_summaries,
        // duration: singleWorkout.duration, // followingWorkoutList[index1][index2].v2_total_video_watch_time_seconds
        duration: followingWorkoutList[index1][index2]
          .v2_total_video_watch_time_seconds
          ? Math.min(
              followingWorkoutList[index1][index2]
                .v2_total_video_watch_time_seconds,
              singleWorkout.duration
            )
          : singleWorkout.duration,

        summaries: singleWorkout.summaries,
        fitness_discipline:
          followingWorkoutList[index1][index2].fitness_discipline,
        created_at: followingWorkoutList[index1][index2].created_at,
        id: followingWorkoutList[index1][index2].id,
        name: followingWorkoutList[index1][index2].name,
      })
    ),
  }));

  const activityList = summaries.map((person) => ({
    username: person.username,
    allWorkoutDetails: person.allWorkoutDetails.map((singleWorkout) => [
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
    ]),
  }));

  /*----- -----*/
  /*----- -----*/
  /*----- -----*/
  /*----- -----*/
  // this needs to be reworked

  const report = summaries.map((person) =>
    person.allWorkoutDetails.reduce(
      (summary, workout) => {
        const output =
          workout.summaries.find(
            (summary) => summary.display_name === "Total Output"
          )?.value ?? 0;
        const distance =
          workout.summaries.find(
            (summary) => summary.display_name === "Distance"
          )?.value ?? 0;
        const calories =
          workout.summaries.find(
            (summary) =>
              summary.display_name === "Total Calories" ||
              summary.display_name === "Calories"
          )?.value ?? 0;
        const minutes = Math.round(workout.duration / 60);
        const minutesWithoutMeditation =
          workout.summaries.length != 0 ? Math.round(workout.duration / 60) : 0;
        return {
          output: summary.output + output,
          distance: summary.distance + distance,
          calories: summary.calories + calories,
          minutes: summary.minutes + minutes,
          minutesWithoutMeditation:
            summary.minutesWithoutMeditation + minutesWithoutMeditation,
        };
      },
      {
        output: 0,
        distance: 0,
        calories: 0,
        minutes: 0,
        minutesWithoutMeditation: 0,
      }
    )
  );
  const workoutTotalSummary = report.map((person) => {
    return [
      {
        display_name: "Total Output",
        value: person.output,
        display_unit: "kj",
      },
      {
        display_name: "Distance",
        value: Math.round(person.distance * 100) / 100,
        display_unit: "mi",
      },
      {
        display_name: "Total Calories",
        value: person.calories,
        display_unit: "kcal",
      },
      {
        display_name: "Total Minutes",
        value: person.minutes,
        display_unit: "min",
      },
      {
        display_name: "Total Minutes*",
        value: person.minutesWithoutMeditation,
        display_unit: "min",
      },
    ];
  });

  const fitnessDisciplineMinutesReport = summaries.map((person) => {
    const summary = allFitnessDisciplines.map((fitnessDiscipline) => {
      let counter = person.allWorkoutDetails.reduce(
        (counter, singleWorkout) =>
          singleWorkout.fitness_discipline === fitnessDiscipline
            ? (counter += Math.round(singleWorkout.duration / 60))
            : counter,
        0
      );
      return { display_name: fitnessDiscipline, value: counter };
    });

    summary.unshift({
      display_name: "total",
      value: summary.reduce((prev, curr) => prev + curr.value, 0),
    });

    return summary;
  });

  const allData = {
    summaries,
    dateRangeForChallenge,
    allFitnessDisciplines,
    activityList,
    workoutTotalSummary,
    userInfo,
    fitnessDisciplineMinutesReport,
    // followingWorkoutList,
    // allWorkoutDetails,
    // userNameToID,
    // userNameToID2,
  };
  return {
    props: {
      allData,
    }, // will be passed to the page component as props
  };
}

function random_rgba() {
  const o = Math.round,
    r = Math.random,
    s = 255;
  return (
    "rgba(" +
    o(r() * s) +
    "," +
    o(r() * s) +
    "," +
    o(r() * s) +
    "," +
    // r().toFixed(1) +
    "1" +
    ")"
  );
}
function random_rgb() {
  const o = Math.round,
    r = Math.random,
    s = 255;
  return "rgb(" + o(r() * s) + "," + o(r() * s) + "," + o(r() * s) + ")";
}
function userToColor(user) {
  const userHash = parseInt(
    crypto.createHash("sha1").update(user).digest("hex").slice(0, 11),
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
    dateRangeForChallenge,
    allFitnessDisciplines,
    activityList,
    workoutTotalSummary,
    userInfo,
    fitnessDisciplineMinutesReport,
    // followingWorkoutList,
    // allWorkoutDetails,
  },
}) {
  // console.log(summaries);
  // console.log(activityList);
  // console.log(followingWorkoutList);
  // console.log(allWorkoutDetails);
  // console.log(userInfo);

  const xAxisRef = useRef();
  const yAxisRef = useRef();
  const navRef = useRef();
  const rangeRef = useRef();

  const xAxisBarRef = useRef();
  const yAxisBarRef = useRef();

  useEffect(() => {
    TagManager.initialize({ gtmId: "G-YDYLK99FDH" });
  });

  const summariesRef = useRef(
    summaries.map((user) => ({
      ...user,
      status: true,
    }))
  );

  const [lineChartData, setLineChartData] = useState(() => ({
    plot_key: 0, // duration // totalOutput
  }));
  const [barChartData, setBarChartData] = useState(() => ({
    plot_key: 0,
  }));
  const [activityListData, setActivityListData] = useState(() => ({
    plot_key: 0,
  }));
  const [displayUserToggle, setDisplayUserToggle] = useState(() =>
    userInfo.map((user) => ({ status: true }))
  );
  // change to object with keys of user names ( can access key by [] )
  const handleUserToggle = (event, index) => {
    // summariesRef.current = summaries.map((user, user_index) => ({
    //   ...user,
    //   status: event.target.checked,
    // }));
    summariesRef.current = summaries.reduce(
      (usersFiltered, user, user_index) => {
        return user_index === index
          ? event.target.checked
            ? (usersFiltered = [...usersFiltered, user])
            : usersFiltered
          : displayUserToggle[user_index].status
          ? (usersFiltered = [...usersFiltered, user])
          : usersFiltered;
      },
      []
    );

    dataRef.current = summariesRef.current.map((user, user_index) => ({
      username: user.username,
      allWorkoutDetails: user.allWorkoutDetails.map(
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

    const _displayUserToggle = [...displayUserToggle];
    _displayUserToggle[index] = { status: event.target.checked };

    summariesRef.current = summaries.map((user, user_index) => ({
      ...user,
      status: displayUserToggle[user_index].status,
    }));
    setDisplayUserToggle(_displayUserToggle);
  };

  // console.log(summariesRef.current);
  // summariesRef.current = summaries.map((user, user_index) => {
  //   return displayUserToggle[user_index].status ? user : null;
  // });

  // summariesRef.current = {};
  // const summariesRef = useRef();
  // summaries.map((user, user_index) => {
  //   displayUserToggle[user_index] ? summariesRef.current.push(user) : null;
  // });

  // summariesRef.current = displayUserToggle.filter(
  //   (user, user_index, summaries) => {
  //     summaries.pop();
  //     return user.status;
  //   }
  // );

  // summariesRef.current = summaries.filter((user, user_index) => {
  //   if (displayUserToggle[user_index] === true) {
  //     return user;
  //   }
  // });
  // console.log(summariesRef.current);

  const workoutTotalSummaryRef = useRef(workoutTotalSummary);
  const fitnessDisciplineMinutesReportRef = useRef(
    fitnessDisciplineMinutesReport
  );

  const totalMinutesRef = useRef(
    summariesRef.current.map((user, user_index) => {
      let userRunningTotal = workoutTotalSummaryRef.current[user_index].find(
        (e) => e.display_name === "Total Minutes"
      ).value;
      const userRunningSum = user.allWorkoutDetails.map((singleWorkout) => {
        userRunningTotal =
          userRunningTotal - Math.round(singleWorkout.duration / 60);
        return userRunningTotal;
      });
      return userRunningSum;
    })
  );
  // const totalMinutesRef = useRef(
  //   summariesRef.current.map((user, user_index) => {
  //     user.allWorkoutDetails.reduce(
  //       (runningSum, singleWorkout) => {
  //         return [
  //           ...runningSum,
  //           (runningSum = runningSum - Math.round(singleWorkout.duration / 60)),
  //         ];
  //       },
  //       [
  //         workoutTotalSummaryRef.current[user_index].find(
  //           (e) => e.display_name === "Total Minutes"
  //         ).value,
  //       ]
  //     );
  //   })
  // );
  // console.log(totalMinutesRef.current);

  const totalOutputRef = useRef(
    summariesRef.current.map((user, user_index) => {
      // let userRunningTotal = workoutTotalSummary[user_index][0].value;
      // get the total value to subtract from (workouts are ordered newest to oldest)
      let userRunningTotal = workoutTotalSummaryRef.current[user_index].find(
        (e) => e.display_name === "Total Output"
      ).value;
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
    summariesRef.current.map((user, user_index) => ({
      username: user.username,
      allWorkoutDetails: user.allWorkoutDetails.map(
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
  // console.log(summariesRef.current);
  // console.log(dataRef.current);
  // console.log(barChartData);

  // create the data array for each user to graph later
  // const [data, setData] = useState(() =>
  //   summaries.map((user, user_index) => ({
  //     username: user.username,
  //     data: user.allWorkoutDetails.map(
  //       ({ created_at, duration }, workout_index) => ({
  //         created_at: new Date(created_at * 1000),
  //         duration: totalMinutes[user_index][workout_index],
  //       })
  //     ),
  //   }))
  // );
  // console.log(dataRef.current);

  // the original data set will be filtered from to get the current data set
  const [originalData, setOriginalData] = useState(() => dataRef.current);

  // not sure how I want to do this yet
  // determing the range of data for all users
  const dateTotalRange = d3.extent(
    originalData
      .map((user) => d3.extent(user.allWorkoutDetails, (d) => d.created_at))
      .flat()
  );

  // set the graphing range to start at the beginning of the challenge
  // set the end date to the maximum date of all users
  // or maybe just set it to the current date?
  // values all in milliseconds

  const dateRangeRef = useRef({
    start: dateRangeForChallenge.start * 1000,
    end: new Date(dateTotalRange[1]).getTime(),
    startPercent: 0.0,
    endPercent: 1.0,
  });

  // const [dateRange, setDateRange] = useState(() => {
  //   // dateRangeRef.current = dateRange ? dateRange : 0;
  //   return {
  //     start: dateRangeForChallenge.start * 1000,
  //     end: new Date(dateTotalRange[1]).getTime(),
  //     startPercent: 0.0,
  //     endPercent: 1.0,
  //   };
  // });
  // console.log(dateRange);

  // function to format the dates for the date pickers
  const formatDate = (date) => new Date(date).toISOString().slice(0, 10);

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

  // get the maximum number of workouts for any user for creating the activities table
  const maxWorkouts = Math.max(
    ...summariesRef.current.map((summary) => summary.allWorkoutDetails.length)
  );

  // not sure how I want to do this yet
  // I want to make an easier way to determine each user's ID number
  const userNameToID = summariesRef.current.map((user, index) => ({
    [user.username]: index,
  }));
  const userNameList = summariesRef.current.map((user, index) => user.username);
  const userNameToID2 = userNameList.map((user, index) => ({ [user]: index }));
  // manually assign them for now
  const userIDNum = { Carrie: 0, David: 1, Tatiana: 2, Ramin: 4 };

  // plan to change this into a hash function to assign each user colors
  // crypto mdn, look up for hasing
  // const [userColor, setUserColor] = useState(() =>
  //   summaries.map((user) => random_rgb())
  // );

  // const hashString = (string) =>
  //   string
  //     .split("")
  //     .map((char) => char.charCodeAt(0))
  //     .reduce((a, b) => a + b, 0);
  // // const COLORS = [
  // //   "pink",
  // //   "purple",
  // //   "indigo",
  // //   "blue",
  // //   "orange",
  // //   "red",
  // //   "yellow",
  // //   "black",
  // //   "whitesmoke",
  // // ];
  // const COLORS = [
  //   "rgb(27, 104, 227)",
  //   "rgb(160, 27, 227)",
  //   "rgb(97, 227, 27)",
  //   "rgb(227, 77, 27)",
  //   "rgb(227, 27, 200)",
  //   "rgb(217, 227, 27)",
  // ];
  // const stringToColor = (string) => COLORS[hashString(string) % COLORS.length];
  // const userColors2 = summaries.map((user) => stringToColor(user.username));

  const [userColor, setUserColor] = useState(() =>
    summariesRef.current.map((user) => userToColor(user.username))
  );

  // calculate deltas to show for the current challenge
  const deltaSummary = {
    total_output: {
      value: Math.abs(
        workoutTotalSummaryRef.current[userIDNum.David][0].value -
          workoutTotalSummaryRef.current[userIDNum.Ramin][0].value
      ),
      leader:
        workoutTotalSummaryRef.current[userIDNum.Ramin][0].value >
        workoutTotalSummaryRef.current[userIDNum.David][0].value
          ? "Ramin"
          : "David",
    },
    total_minutes: {
      value: Math.abs(
        workoutTotalSummaryRef.current[userIDNum.Tatiana][3].value -
          workoutTotalSummaryRef.current[userIDNum.Carrie][3].value
      ),
      leader:
        workoutTotalSummaryRef.current[userIDNum.Tatiana][3].value >
        workoutTotalSummaryRef.current[userIDNum.Carrie][3].value
          ? "Tatiana"
          : "Carrie",
    },
  };

  /***** things to add *****/
  // check boxes to exclude people
  // single max workout summaries
  // use checkboxes to determine what to include in the total summaries

  const margin = { top: 30, right: 50, bottom: 30, left: 50 };
  const width = 800 - margin.left - margin.right;
  const height = 500 - margin.top - margin.bottom;

  const navHeight = height * 0.2;
  const ratio = {
    left: margin.left / (width + margin.left + margin.right),
    right: margin.right / (width + margin.left + margin.right),
  };

  // const [navWidth, setNavWidth] = useState(
  //   () => navRef.current?.clientWidth ?? 300,
  //   [navRef.current]
  // );
  // console.log(navWidth)
  const navWidth = navRef.current?.clientWidth ?? 300;
  const min = navWidth * ratio.left;
  const totalWidth = navWidth - navWidth * ratio.right - min;
  // console.log({
  //   start: min,
  //   width: totalWidth,
  // });
  const rangeWidth = rangeRef.current?.clientWidth ?? 300;
  const max_bar_start_percentage =
    (navWidth - rangeWidth - navWidth * ratio.right) / totalWidth;
  const max_bar_end_percentage =
    (navWidth - navWidth * ratio.right) / totalWidth;
  const sliderEndWidthPixels = navWidth * 0.02;
  // console.log("min: " + min + " navwidth: " + navWidth);

  const [sliderState, setSliderState] = useState(() => ({
    // start: min,
    // width: totalWidth,
    start: 50,
    width: 250,
  }));

  // console.log(sliderState);
  const sliderRef = useRef({
    start: sliderState.start,
    width: sliderState.width,
    dragDirection: null,
  });
  const sliderEventRef = useRef({});
  // console.log(sliderRef);

  // do I want the y value to change when scrolling in the graph?
  const yValueRangeAllData = d3.extent(
    originalData
      .map((user) =>
        d3.extent(
          user.allWorkoutDetails,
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

  // total range of graph in milliseconds
  const totalTimeRangeMS =
    new Date(dateTotalRange[1]).getTime() - dateRangeForChallenge.start * 1000;

  const marginPercent = {
    top: margin.top / navWidth,
    right: margin.right / navWidth,
    bottom: margin.bottom / navWidth,
    left: margin.left / navWidth,
  };
  // function to bound slider range
  const clamp = (n, min, max) => Math.max(Math.min(n, max), min);

  // rewrite to be on percentages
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
          // console.log(
          //   sliderRef.current.start,
          //   sliderRef.current.width,
          //   clampX,
          //   currMin,
          //   currMax,
          //   sliderEndWidthPixels
          // );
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
          // console.log(clampX, currMin, currMax);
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

          // console.log(
          //   sliderRef.current.start,
          //   sliderRef.current.width,
          //   currMin,
          //   currMax,
          //   sliderEndWidthPixels
          // );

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

          // not needed if the resizing problem is fixed
          // if (sliderState.start < min) {
          //   setSliderState((state) => ({
          //     ...state,
          //     start: min,
          //   }));
          // }
          // if (sliderState.width > min + totalWidth) {
          //   setSliderState((state) => ({
          //     ...state,
          //     width: totalWidth - sliderState.start + min,
          //   }));
          // }
          break;
        }
        default:
      }
    })();
  };

  // setup d3 charts
  let xScale = d3
    .scaleTime()
    // .domain(d3.extent(dateTotalRange))
    .domain(d3.extent([dateRangeRef.current.start, dateRangeRef.current.end]))
    .range([0, width]);
  let yScale = d3
    .scaleLinear()
    // .domain([0, d3.max(yValueRangeAllData)])
    .domain(yValueRangeCurrData)
    .range([height, 0]);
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
  // console.log(workoutTotalSummary);
  const barChartYMax = Math.max(
    ...workoutTotalSummaryRef.current.map(
      (user) => user[barChartData.plot_key].value
    )
  );
  // console.log(barChartYMax);

  const marginBar = { top: 20, right: 15, bottom: 20, left: 45 };
  const widthBar = 350 - marginBar.left - marginBar.right;
  const heightBar = 250 - marginBar.top - marginBar.bottom;
  let xScaleBar = d3
    .scaleBand()
    // .domain(d3.extent(dateTotalRange))
    .domain(summariesRef.current.map((user) => user.username))
    .range([0, widthBar]);
  let yScaleBar = d3
    .scaleLinear()
    .domain([0, barChartYMax])
    .range([heightBar, 0]);
  // let bar = d3
  //   .data()
  //   .x((d) => xScaleBar(d.username))
  //   .y((d) => yScaleBar(d.value));
  useEffect(() => {
    if (xAxisBarRef.current) {
      let xAxisBar = d3.axisBottom().scale(xScaleBar);
      d3.select(xAxisBarRef.current).call(xAxisBar);
    }

    if (yAxisBarRef.current) {
      let yAxisBar = d3.axisLeft().scale(yScaleBar);
      d3.select(yAxisBarRef.current).call(yAxisBar);
    }
  }, [xScaleBar, yScaleBar]);

  // filter data by current date start/end filters
  // useEffect(() => {
  //   setData(() =>
  //     originalData.map((user) => {
  //       const result = user.data.filter(
  //         (date) =>
  //           date.created_at.getTime() >= dateRangeRef.current.start &&
  //           date.created_at.getTime() <= dateRangeRef.current.end
  //       );
  //       // console.log(result);
  //       return { username: user.username, data: result };
  //     })
  //   );
  // }, [sliderState]);
  useEffect(() => {
    dataRef.current = originalData.map((user) => ({
      username: user.username,
      allWorkoutDetails: user.allWorkoutDetails.filter(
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
    <div className={styles.container}>
      <Head>
        <title>Pelotrack</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className={styles.main}>
        <h1 className={styles.title}>Pelotrack</h1>

        <p className={styles.description}>
          <i>
            A custom built server-side rendering application to connect to
            Peloton&#39;s undocumented API
          </i>
          <br></br>
          <br></br>
          <br></br>
          This application has one purpose:<br></br>
          <b>To quantify how badly I am beating David.</b> <br></br> <br></br>
          <a href="https://mostexpensively.com/most-expensive-restaurants-in-nyc/">
            Tatiana and Ramin&apos;s Research
          </a>
          <br></br>
        </p>
        <text className={styles.description2}>Naviation:</text>
        <ul>
          <li>
            <Link href="/">
              <a>Go to Home</a>
            </Link>
          </li>
          <li>
            <Link href="/challenge_2">
              <a>Go to Challenge 2</a>
            </Link>
          </li>
        </ul>
        <br></br>
        <text className={styles.description2}>
          Select Users to Display (not working yet)
        </text>
        <form>
          <br></br>
          {summariesRef.current.map((user, user_index) => (
            <label key={user.username}>
              <input
                id={user.username}
                type="checkbox"
                checked={displayUserToggle[user_index].status}
                // onChange={(user_index) => {
                //   console.log(user_index);
                //   handleUserToggle(user_index);
                // }}
                onChange={(event) => handleUserToggle(event, user_index)}
              ></input>
              {user.username}
            </label>
          ))}
        </form>
        <br></br>

        <br></br>
        <br></br>
        <div>
          <p className={styles.description3}>
            {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                // timeStyle: "short",
                // hourCycle: "h12",
                timeZone: "America/New_York",
              }
            )}{" "}
            to{" "}
            {new Date(dateRangeForChallenge.end * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                // timeStyle: "short",
                // hourCycle: "h12",
                timeZone: "America/New_York",
              }
            )}
          </p>
          <p className={styles.description2}>
            {dateDelta.start} days elapsed | {dateDelta.end} days remaining
          </p>

          <p className={styles.description3}>
            Last Updated:{" "}
            {new Date(dateRangeForChallenge.curr * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                timeStyle: "short",
                hourCycle: "h12",
                timeZone: "America/New_York",
              }
            )}
          </p>
        </div>

        <br></br>
        <br></br>

        <div>
          <table className={styles.card}>
            <caption>Challenge Deltas</caption>
            <thead>
              <tr>
                <th>Category</th>
                <th>Delta</th>
                <th>Leader</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Total Output (kJ)</td>
                <td>{deltaSummary.total_output.value}</td>
                <td>{deltaSummary.total_output.leader}</td>
              </tr>
              <tr>
                <td>Total Minutes</td>
                <td>{deltaSummary.total_minutes.value}</td>
                <td>{deltaSummary.total_minutes.leader}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <br></br>
        <br></br>
        <br></br>

        <div>
          {workoutTotalSummaryRef.current[0].map((total, index) => (
            <button
              className={styles.buttonDark}
              key={total.display_name}
              onClick={(event) => {
                setBarChartData(() => ({
                  plot_key: index,
                }));
              }}
            >
              {total.display_name}
            </button>
          ))}
        </div>
        <div className={styles.barChart}>
          <figure>
            <p className={styles.description}>
              {
                workoutTotalSummaryRef.current[0][barChartData.plot_key]
                  .display_name
              }{" "}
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
                {summariesRef.current.map((user, user_index) => (
                  <rect
                    key={user.username}
                    x={xScaleBar(user.username)}
                    y={yScaleBar(
                      workoutTotalSummaryRef.current[user_index][
                        barChartData.plot_key
                      ].value
                    )}
                    height={yScaleBar(
                      barChartYMax -
                        workoutTotalSummaryRef.current[user_index][
                          barChartData.plot_key
                        ].value
                    )}
                    width={xScaleBar.bandwidth()}
                    fill={userColor[user_index]}
                  ></rect>
                ))}
                {summariesRef.current.map((user, user_index) => (
                  <text
                    key={user.username}
                    className="label"
                    textAnchor="middle"
                    x={xScaleBar(user.username) + xScaleBar.bandwidth() / 2}
                    y={
                      yScaleBar(
                        workoutTotalSummaryRef.current[user_index][
                          barChartData.plot_key
                        ].value
                      ) - 10
                    }
                  >
                    {Math.round(
                      workoutTotalSummaryRef.current[user_index][
                        barChartData.plot_key
                      ].value
                    )}
                  </text>
                ))}
              </g>
              <g
                ref={xAxisBarRef}
                transform={`translate(${marginBar.left}, ${
                  heightBar + marginBar.bottom
                })`}
              />
              <g
                ref={yAxisBarRef}
                transform={`translate(${marginBar.left}, ${marginBar.top})`}
              />
            </svg>
          </figure>
        </div>
        <br></br>
        <br></br>

        <br></br>
        <br></br>
        <div>
          <button
            className={styles.buttonDark}
            onClick={(event) => {
              setLineChartData(() => ({
                plot_key: 0,
              }));
            }}
          >
            Total Minutes
          </button>
          <button
            className={styles.buttonDark}
            onClick={(event) => {
              setLineChartData(() => ({
                plot_key: 1,
              }));
            }}
          >
            Total Output
          </button>
        </div>
        <p className={styles.description}>
          {lineChartData.plot_key >= 1
            ? "Total Output Over Time"
            : "Total Minutes Over Time"}
        </p>
        <table>
          <tbody>
            <tr>
              {summariesRef.current.map((user, index_user) => (
                <td
                  key={user.username}
                  style={{ color: userColor[index_user] }}
                >
                  &nbsp;<b>{user.username}</b>&nbsp;
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        <div className={styles.lineGraph}>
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
                    stroke={userColor[index_user]}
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
            <nav className={styles.nav}>
              <svg
                ref={navRef}
                viewBox={`0 0 ${
                  width + margin.left + margin.right
                } ${navHeight}`}
              >
                <g transform={`translate(${margin.left}, 0)`}>
                  {originalData.map((user, index_user) => (
                    <path
                      key={user.username}
                      d={navLine(user.allWorkoutDetails)}
                      stroke={userColor[index_user]}
                      strokeWidth="2"
                      fill="none"
                    />
                  ))}
                </g>
              </svg>
              <button
                ref={rangeRef}
                style={{
                  // transform: `translateX(${dragState.xc}px)`,
                  // width: `${dragState.rangeWidthC}px`,
                  // transform: `translateX(${dateRange.startPercent * 100}%)`,
                  // width: `${dateRange.endPercent * 100}%`,
                  // transform: `translateX(${
                  //   dateRange.startPercent * navWidth
                  // }px)`,
                  // width: `${
                  //   (dateRange.endPercent - dateRange.startPercent) * navWidth
                  // }px`,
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
          <div className={styles.card2}>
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
            <br></br>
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
        </div>

        <br></br>
        <br></br>

        <br></br>
        <label className={styles.description2}>
          Select Users to Display (not working yet)
        </label>
        <form>
          <br></br>
          {userInfo.map((user, user_index) => (
            <label key={user.username}>
              <input
                id={user.username}
                type="checkbox"
                checked={displayUserToggle[user_index].status}
                // onChange={(user_index) => {
                //   console.log(user_index);
                //   handleUserToggle(user_index);
                // }}
                onChange={(event) => handleUserToggle(event, user_index)}
              ></input>
              {user.username}
            </label>
          ))}
        </form>
        <br></br>

        <div className={styles.grid}>
          <table className={styles.card}>
            <caption>
              Total Stats (Since{" "}
              {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
                "en-US",
                {
                  dateStyle: "long",
                  // timeStyle: "short",
                  hourCycle: "h12",
                  timeZone: "America/New_York",
                }
              )}
              )
            </caption>
            <thead>
              <tr>
                <th>Category</th>
                {summariesRef.current.map((user) => (
                  <th key={user.username}>{user.username}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {workoutTotalSummaryRef.current[0].map((total, index) => (
                <tr key={index}>
                  <td>{total.display_name}</td>
                  {workoutTotalSummaryRef.current.map((user, index2) => (
                    <td key={index + "-" + index2}>{user[index].value}</td>
                  ))}
                </tr>
              ))}
              <tr>
                <td colSpan={summariesRef.current.length + 1}>
                  * Total minutes without meditation
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className={styles.grid}>
          <table className={styles.card}>
            <caption>
              Total Workouts by Discipline (Since{" "}
              {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
                "en-US",
                {
                  dateStyle: "long",
                  // timeStyle: "short",
                  hourCycle: "h12",
                  timeZone: "America/New_York",
                }
              )}
              )
            </caption>
            <thead>
              <tr>
                <th>Category</th>
                {summariesRef.current.map((user) => (
                  <th key={user.username}>{user.username}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {summariesRef.current[0].fitnessDisciplineReport.map(
                (fitnessDiscipline, index) => (
                  <tr key={index}>
                    <td>{fitnessDiscipline.display_name}</td>
                    {summariesRef.current.map((user, index2) => (
                      <td key={index + "-" + index2}>
                        {user.fitnessDisciplineReport[index].value}
                      </td>
                    ))}
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.grid}>
          <table className={styles.card}>
            <caption>
              Total Minutes by Discipline (Since{" "}
              {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
                "en-US",
                {
                  dateStyle: "long",
                  // timeStyle: "short",
                  hourCycle: "h12",
                  timeZone: "America/New_York",
                }
              )}
              )
            </caption>
            <thead>
              <tr>
                <th>Category</th>
                {summariesRef.current.map((user) => (
                  <th key={user.username}>{user.username}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fitnessDisciplineMinutesReportRef.current[0].map(
                (fitnessDiscipline, index_fitnessDiscipline) => (
                  <tr key={index_fitnessDiscipline}>
                    <td>{fitnessDiscipline.display_name}</td>
                    {summariesRef.current.map((user, index_user) => (
                      <td key={index_fitnessDiscipline + "-" + index_user}>
                        {
                          fitnessDisciplineMinutesReportRef.current[index_user][
                            index_fitnessDiscipline
                          ].value
                        }
                        <br></br>
                        {Math.round(
                          (fitnessDisciplineMinutesReportRef.current[
                            index_user
                          ][index_fitnessDiscipline].value /
                            fitnessDisciplineMinutesReportRef.current[
                              index_user
                            ][0].value) *
                            100
                        )}
                        %
                      </td>
                    ))}
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>

        <br></br>
        <br></br>

        <p>
          Listing of all Activities (Since{" "}
          {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
            "en-US",
            {
              dateStyle: "long",
              // timeStyle: "short",
              hourCycle: "h12",
              timeZone: "America/New_York",
            }
          )}
          )
        </p>
        <div>
          {summariesRef.current.map((user, user_index) => (
            <button
              className={styles.buttonDark}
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
        <div className={styles.grid2}>
          <table className={styles.card2}>
            <thead>
              <tr>
                <th
                  colSpan={
                    activityList[activityListData.plot_key].allWorkoutDetails[0]
                      .length
                  }
                  key={activityList[activityListData.plot_key].username}
                >
                  {activityList[activityListData.plot_key].username}
                </th>
              </tr>
              <tr>
                {activityList[
                  activityListData.plot_key
                ].allWorkoutDetails[0].map((e, index) => (
                  <th key={index} colSpan={1}>
                    {e.display_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activityList[activityListData.plot_key].allWorkoutDetails.map(
                (singleWorkout, index1) => (
                  <tr key={index1}>
                    {singleWorkout.map((e, index2) => (
                      <td key={index2}>{e.value}</td>
                    ))}
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>

        {/* <div className={styles.grid2}>
          <table className={styles.card2}>
            <caption>
              Listing of all Activities (Since{" "}
              {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
                "en-US",
                {
                  dateStyle: "long",
                  // timeStyle: "short",
                  hourCycle: "h12",
                  timeZone: "America/New_York",
                }
              )}
              )
            </caption>
            <thead>
              <tr>
                {activityList.map((user) => (
                  <th
                    colSpan={activityList[4].allWorkoutDetails[0].length}
                    key={user.username}
                  >
                    {user.username}
                  </th>
                ))}
              </tr>
              <tr>
                {activityList.map(
                  (user) =>
                    // user.allWorkoutDetails[0]?.map((e) => (
                    // if the user doesn't have any workouts this messes up the formatting
                    // therefore for now I am just using one that has workouts
                    // activityList[4].allWorkoutDetails[0].map((e) => (
                    user.allWorkoutDetails[0]?.map((e, index) => (
                      <th key={index} colSpan={1}>
                        {e.display_name}
                      </th>
                    )) || (
                      <th
                        key={index}
                        colSpan={user.allWorkoutDetails[0].length}
                      >
                        xxx
                      </th>
                    )
                )}
              </tr>
            </thead>
            <tbody>
              {Array.from(Array(maxWorkouts).keys()).map((i) => (
                <tr key={i}>
                  {activityList.map(
                    (user, index) =>
                      user.allWorkoutDetails[i]?.map((e, index2) => (
                        <td key={i + "-" + index + "-" + index2}>{e.value}</td>
                      )) || (
                        <td
                          key={i + "-" + index}
                          colSpan={user.allWorkoutDetails[0].length}
                        ></td>
                      )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div> */}
      </main>
    </div>
  );
}
