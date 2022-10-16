import Link from "next/link";
import Head from "next/head";
import React, { useRef, useState, useEffect } from "react";
import TagManager from "react-gtm-module";
import NProgress from "nprogress";
import { useRouter } from "next/router";
import { verify } from "../../components/util";
import { css } from "@emotion/react";

export async function getServerSideProps(context) {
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

  const allData = {
    user_id,
    session_id,
    dbFound,
  };

  return {
    props: { allData }, // will be passed to the page component as props
  };
}

export default function HomeApp({ allData: { user_id, session_id, dbFound } }) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
  }, []);
  const router = useRouter();

  // if we need to refresh serversideprops
  // const refreshData = () => {
  //   router.replace(router.asPath);
  // };

  const [dateRange, setDateRange] = useState(() => ({
    start: null,
    end: null,
  }));

  let dbVersion = 1;

  const followingDB = useRef(null);
  const followingAPI = useRef(null);

  const timeZoneOffsetSec = new Date().getTimezoneOffset() * 60 * 1;
  const timeZoneName = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const getFollowing = async ({ session_id, user_id }) => {
    const sendToAPI = { session_id, user_id };
    const dataFromAPI = await fetch("/api/getFollowingByUserID", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sendToAPI),
    });
    if (dataFromAPI.status >= 300) {
      console.log("error");
      return null;
    } else {
      const following = await dataFromAPI.json();
      console.log("following", following);
      writeFollowingToDB({ data: following });
      return following;
    }
  };

  const compareFollowing = async () => {
    followingAPI.current = getFollowing({ session_id, user_id });
  };

  const getWorkoutData = async () => {
    const sendToAPI = {
      session_id,
      following: { ...followingAPI.current, user_id },
    };
    const dataFromAPI = await fetch("/api/allWorkoutsByUserID", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sendToAPI),
    });
    if (dataFromAPI.status >= 300) {
      console.log("error");
      return null;
    } else {
      const workoutData = await dataFromAPI.json();
      console.log("workoutData", workoutData);
      // writeWorkoutDataToDB({ data: workoutData });
      return workoutData;
    }
  };

  function readFromDB() {
    const request = indexedDB.open(`PeloDuel_${user_id}`);

    request.onerror = function (event) {
      console.error("An error occurred with IndexedDB");
      console.error(event);
    };

    request.onupgradeneeded = function () {
      const db = request.result;
      // const dateRange = db.createObjectStore("dateRange", { keyPath: "key" });
      const following = db.createObjectStore("following", { keyPath: "key" });
    };

    request.onsuccess = function () {
      // console.log("Database opened successfully");
      const db = request.result;

      dbVersion = request.result.version;
      if (!db.objectStoreNames.contains("following")) {
        dbVersion++;
        followingDB.current = null;
      } else {
        const followingQuery = db
          .transaction("following", "readwrite")
          .objectStore("following")
          .getAll();

        followingQuery.onsuccess = function () {
          followingDB.current = followingQuery.result;
          console.log("followingDB", followingDB.current);
        };
      }

      const transaction = db.transaction("dateRange", "readwrite");
      const dateRange = transaction.objectStore("dateRange");

      const idQuery = dateRange.get(1);
      idQuery.onsuccess = function () {
        // console.log("idQuery", idQuery.result);
        setDateRange(() => ({
          start: idQuery.result.start,
          end: idQuery.result.end,
        }));

        transaction.oncomplete = function () {
          db.close();
        };
      };
    };
  }

  function writeFollowingToDB({ data }) {
    const currDate = new Date().getTime();
    console.log("currDate", currDate, "dbVersion", dbVersion);
    const request = indexedDB.open(`PeloDuel_${user_id}`, dbVersion);

    request.onerror = function (event) {
      console.error("An error occurred with IndexedDB");
      console.error(event);
    };

    request.onupgradeneeded = function () {
      if (dbFound) {
        const db = request.result;
        dbVersion = request.newVersion;
        // if (db.objectStoreNames.contains("dateRange")) {
        //   db.deleteObjectStore("dateRange");
        // }
        // const store_dateRange = db.createObjectStore("dateRange", {
        //   keyPath: "key",
        // });
        if (db.objectStoreNames.contains("following")) {
          db.deleteObjectStore("following");
        }
        const store_following = db.createObjectStore("following", {
          keyPath: "user_id",
        });

        // if (db.objectStoreNames.contains("asdf")) {
        //   db.deleteObjectStore("asdf");
        // }
      }
    };
    request.onsuccess = function () {
      const db = request.result;
      const transaction = db.transaction("following", "readwrite");
      const store_following = transaction.objectStore("following");

      data.data.map((user, user_index) =>
        store_following.put({
          user_id: user.id,
          selected: true,
        })
      );

      transaction.oncomplete = function () {
        db.close();
      };
    };
  }
  // function readFromDB2() {
  //   const request = indexedDB.open(`PeloDuel_${user_id}`);
  //   request.onerror = function (event) {
  //     console.error("An error occurred with IndexedDB");
  //     console.error(event);
  //   };

  //   request.onupgradeneeded = function () {
  //     const db = request.result;
  //     const store = db.createObjectStore("dateRange", { keyPath: "key" });
  //   };
  //   request.onsuccess = function () {
  //     // console.log("Database opened successfully");
  //     const db = request.result;
  //     const transaction = db.transaction("dateRange", "readwrite");
  //     const store = transaction.objectStore("dateRange");

  //     const idQuery = store.get(1);
  //     idQuery.onsuccess = function () {
  //       // console.log("idQuery", idQuery.result);
  //       setDateRange(() => ({
  //         start: idQuery.result.start,
  //         end: idQuery.result.end,
  //       }));

  //       transaction.oncomplete = function () {
  //         db.close();
  //       };
  //     };
  //   };
  // }

  useEffect(() => {
    const indexedDB =
      window.indexedDB ||
      window.mozIndexedDB ||
      window.webkitIndexedDB ||
      window.msIndexedDB ||
      window.shimIndexedDB;

    if (!indexedDB) {
      console.log("IndexedDB could not be found in this browser.");
    }

    if (dbFound) {
      readFromDB();

      // const following = getFollowing({ session_id, user_id });
      compareFollowing();
    }
  }, []);

  const handleSubmit = async (event) => {
    NProgress.start();
    event.preventDefault();

    try {
      const userLogout = await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: null,
      });
      // const userLogoutResponse = await userLogout.json();

      NProgress.done();
      if (userLogout.status < 300) {
        router.push("/login");
      } else {
        console.log("logout failed");
      }
    } catch (error) {
      console.log("logout failed");
      NProgress.done();
    }
  };

  return (
    <div>
      <Head>
        <title>Logged in Home</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          min-height: 80vh;
        `}
      >
        <button
          css={css`
            font-size: min(4vw, 16px);
            margin: 30px 0 10px 0;
            padding: 10px;
            border: 0;
            border-radius: 5px;
            color: white;
            background-color: #2e6bbb;
          `}
          onClick={(event) => {
            handleSubmit(event);
          }}
        >
          Logout
        </button>
        <ul
          css={css`
            display: flex;
            flex-direction: column;
            /* align-items: center; */
            margin: 20px;
            list-style-type: circle;
            & > li {
              margin: 10px 0 10px 0;
            }
            & > div :first-of-type {
              margin: 10px 0 20px 0;
            }
            & > div > li {
              margin: 10px 0 10px 0;
            }
          `}
        >
          {dbFound ? (
            <div>
              <li>
                <Link
                  href={{
                    pathname: "/app/challenge",
                    query: { start: dateRange.start, end: dateRange.end },
                  }}
                >
                  <a>
                    Challenge{" "}
                    {dateRange.start
                      ? "(" +
                        new Date(dateRange.start * 1000).toLocaleString(
                          "en-US",
                          {
                            dateStyle: "short",
                            // timeStyle: "short",
                            // hourCycle: "h12",
                            timeZone: timeZoneName,
                          }
                        ) +
                        " to " +
                        new Date(dateRange.end * 1000).toLocaleString("en-US", {
                          dateStyle: "short",
                          // timeStyle: "short",
                          // hourCycle: "h12",
                          timeZone: timeZoneName,
                        }) +
                        ")"
                      : null}
                  </a>
                </Link>
              </li>
              <li
                css={css`
                  margin: 10px 0 10px 0;
                `}
              >
                <Link href="/app/set_challenge_dates">
                  <a>Edit Challenge Dates</a>
                </Link>
              </li>
            </div>
          ) : (
            <li>
              <Link href="/app/set_challenge_dates">
                <a>Set Challenge Dates</a>
              </Link>
            </li>
          )}
          <li>
            <Link href="/app/personal_stats">
              <a>Individual Workout Details</a>
            </Link>
          </li>
          <li>
            <Link href="/app/comparison_stats">
              <a>Workout Comparison Between Users</a>
            </Link>
          </li>
        </ul>
      </main>
    </div>
  );
}
