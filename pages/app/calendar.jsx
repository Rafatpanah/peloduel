import Head from "next/head";
import Image from "next/image";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import TagManager from "react-gtm-module";
import LineGraph from "../../components/line_graph";
import NProgress from "nprogress";
import { indexToColor, stringToColor, verify } from "../../components/util";
import { css } from "@emotion/react";
import * as d3 from "d3";
import Calendar from "../../components/Calendar";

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
    return fetch(`https://api.onepeloton.com/api/user/${id}/calendar`, {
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
    return fetch(`https://api.onepeloton.com/api/user/${id}/overview`, {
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

  // const workoutList = await Promise.all([
  //   ...following.data.map((e) => getWorkoutList({ id: e.id })),
  //   getWorkoutList({ id: user_id }),
  // ]);

  const calendarList = await Promise.all([
    ...userInfo.map((e) => getUserCalendar({ id: e.id })),
  ]);

  // console.log(userInfo);

  // const workoutList = await Promise.all([
  //   ...userInfo.data.map((e) => getWorkoutList({ id: e.id })),
  // ]);

  const allData = {
    userInfo,
    // workoutList,
    session_id,
    calendarList,
  };
  return {
    props: {
      allData,
    }, // will be passed to the page component as props
  };
}

export default function Home({
  allData: { userInfo, session_id, calendarList },
}) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
  });

  // console.log({ userInfo, calendarList });

  return (
    <div>
      <Head>
        <title>Comparison</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main
        css={css`
          display: flex;
          flex-direction: column;
          text-align: center;
          align-content: center;
        `}
      >
        <p
          css={css`
            font-size: min(5vw, 20px);
          `}
        >
          Look at everyone&apos;s active days in one place!
        </p>
        <div
          css={css`
            padding: 20px;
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
        <div>
          <h1>Active Days Calendar</h1>
          <ul
            css={css`
              padding: 0;
            `}
          >
            {userInfo.map((user, index) => (
              <li
                key={index}
                css={css`
                  list-style: none;
                  padding: 0;
                  font-size: min(2.8vw, 16px);
                  color: ${indexToColor(index)};
                `}
              >
                {user.username}
              </li>
            ))}
          </ul>
          <Calendar
            {...{
              margin: { top: 30, right: 20, bottom: 30, left: 20 },
              totalWidth: 800,
              totalHeight: 180,
              data: calendarList,
            }}
          />
        </div>
      </main>
    </div>
  );
}
