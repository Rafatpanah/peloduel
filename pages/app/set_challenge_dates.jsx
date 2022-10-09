import Head from "next/head";
import Image from "next/image";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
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

  const allData = { session_id, user_id, dbFound };
  return {
    props: {
      allData,
    }, // will be passed to the page component as props
  };
}

export default function Home({ allData: { session_id, user_id, dbFound } }) {
  // https://dev.to/alexeagleson/how-to-use-indexeddb-to-store-data-for-your-web-application-in-the-browser-1o90

  const router = useRouter();

  const [doesDBExist, setDoesDBExist] = useState(() => dbFound);

  const [dateRange, setDateRange] = useState(() => ({
    start: null,
    end: null,
  }));

  const timeZoneOffsetSec = new Date().getTimezoneOffset() * 60 * 1;
  const timeZoneName = Intl.DateTimeFormat().resolvedOptions().timeZone;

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

    if (doesDBExist) {
      readFromDB();
    }
  }, []);

  useEffect(() => {
    if (dateRange.start != null && dateRange.end != null) {
      writeToDB();
    }
  }, [dateRange]);

  // function to format the dates for the date pickers
  const formatDate = (date) => new Date(date).toISOString().slice(0, 10);

  const updateJWTToken = async ({ doesDBExist }) => {
    console.log("sneakily log user out");
    const userLogout = await fetch("/api/auth/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });
    if (userLogout.status >= 300) {
      console.log("error");
    }

    console.log("sneakily recreate JWT token");
    const sendToAPI = { session_id, user_id, dbFound: doesDBExist };
    const userLogin = await fetch("/api/auth/modifyJWT", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sendToAPI),
    });
    if (userLogin.status >= 300) {
      console.log("error");
    }
    console.log("sneakily done");
  };

  function writeToDB() {
    const request = indexedDB.open(`PeloDuel_${user_id}`, 1);
    request.onerror = function (event) {
      console.error("An error occurred with IndexedDB");
      console.error(event);
    };

    request.onupgradeneeded = function () {
      if (!doesDBExist) {
        updateJWTToken({ doesDBExist: true });
      }
      const db = request.result;
      const oldVersion = request.oldVersion;
      const newVersion = request.newVersion;
      if (!db.objectStoreNames.contains("dateRange")) {
        const store = db.createObjectStore("dateRange", { keyPath: "key" });
      }
      if (db.objectStoreNames.contains("asdf")) {
        db.deleteObjectStore("asdf");
      }
    };
    request.onsuccess = function () {
      // console.log("Database opened successfully");
      const db = request.result;
      const transaction = db.transaction("dateRange", "readwrite");
      const store = transaction.objectStore("dateRange");
      store.put({ key: 1, start: dateRange.start, end: dateRange.end });

      transaction.oncomplete = function () {
        db.close();
        setDoesDBExist(true);
      };
    };
  }
  function readFromDB() {
    const request = indexedDB.open(`PeloDuel_${user_id}`, 1);
    request.onerror = function (event) {
      console.error("An error occurred with IndexedDB");
      console.error(event);
    };

    request.onupgradeneeded = function () {
      const db = request.result;
      const store = db.createObjectStore("dateRange", { keyPath: "key" });
    };
    request.onsuccess = function () {
      // console.log("Database opened successfully");
      const db = request.result;
      const transaction = db.transaction("dateRange", "readwrite");
      const store = transaction.objectStore("dateRange");

      const idQuery = store.get(1);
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

  const handleSubmit = async (event) => {
    NProgress.start();
    event.preventDefault();

    router.push({
      pathname: "/app/challenge",
      query: { start: dateRange.start, end: dateRange.end },
    });

    // doesDBExist ? readFromDB() : writeToDB();
  };

  return (
    <div>
      <Head>
        <title>Set Challenge Dates</title>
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
        <Link href="/app">
          <a>Home</a>
        </Link>
        <p>Set the date range for your challenege</p>

        {/* need to add validation to date ranges */}
        <div>
          <form
            css={css`
              & > div {
                padding: 10px;
              }
            `}
            onSubmit={handleSubmit}
          >
            <div>
              <label>
                Start Date:&nbsp;
                <input
                  type="date"
                  value={
                    dateRange.start ? formatDate(dateRange.start * 1000) : ""
                  }
                  onChange={(event) => {
                    setDateRange((state) => ({
                      ...state,
                      start:
                        new Date(event.target.value).getTime() / 1000 +
                        timeZoneOffsetSec,
                    }));
                  }}
                />
              </label>
            </div>
            <div>
              <label>
                End Date:&nbsp;
                <input
                  type="date"
                  value={dateRange.end ? formatDate(dateRange.end * 1000) : ""}
                  onChange={(event) => {
                    setDateRange((state) => ({
                      ...state,
                      end:
                        new Date(event.target.value).getTime() / 1000 +
                        timeZoneOffsetSec,
                    }));
                  }}
                />
              </label>
            </div>
            <div>
              <input
                css={css`
                  margin: 10px;
                  color: white;
                  background-color: #2e6bbb;
                  font-size: min(4vw, 16px);
                  padding: 10px;
                  border: solid;
                  border-radius: 10px;
                  border-width: 1px;
                  :hover {
                    background-color: darkblue;
                  }
                `}
                type="submit"
                value="Submit"
              ></input>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
