import Head from "next/head";
import Image from "next/image";
import styles from "../../styles/Home.module.css";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import TagManager from "react-gtm-module";
import NProgress from "nprogress";
import { verify } from "../../components/util";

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

  const [doesDBExist, setDoesDBExist] = useState(() => false);
  const [dateRange, setDateRange] = useState(() => ({
    start: null,
    end: null,
  }));

  const timeZoneOffsetSec = new Date().getTimezoneOffset() * 60 * 1;
  const timeZoneName = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const checkIfDBExists = async ({ dbname }) =>
    await indexedDB
      .databases()
      .then((databases) =>
        setDoesDBExist(databases.map((db) => db.name).includes(dbname))
      );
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
    checkIfDBExists({ dbname: `PeloDuel_${user_id}` });
  }, []);

  // function to format the dates for the date pickers
  const formatDate = (date) => new Date(date).toISOString().slice(0, 10);

  function createDB() {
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
      console.log("Database opened successfully");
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
  function readDB() {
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
      console.log("Database opened successfully");
      const db = request.result;
      const transaction = db.transaction("dateRange", "readwrite");
      const store = transaction.objectStore("dateRange");

      const idQuery = store.get(1);
      idQuery.onsuccess = function () {
        console.log("idQuery", idQuery.result);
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

    // const userLogin = await fetch("/api/auth/login", {
    //   method: "POST",
    //   headers: {
    //     "Content-Type": "application/json",
    //   },
    //   body: JSON.stringify(userCredentials),
    // });
    // const userLoginResponse = await userLogin.json();

    NProgress.done();

    // doesDBExist ? router.push("/app/challenge/") : null;

    doesDBExist ? readDB() : createDB();
  };
  console.log("dateRange", dateRange);

  return (
    <div className={styles.container}>
      <Head>
        <title>Set Challenge Dates</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className={styles.main}>
        <h1 className={styles.title}>PeloDuel</h1>
        <Link href="/app">
          <a>Home</a>
        </Link>
        <p className={styles.description}>
          Set the date range for your challenege
        </p>

        <div>
          <form onSubmit={handleSubmit}>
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
            &nbsp;&nbsp;&nbsp;
            <label>
              End Date:&nbsp;
              <input
                type="date"
                value={dateRange.start ? formatDate(dateRange.end * 1000) : ""}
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
            &nbsp;&nbsp;&nbsp;
            <input type="submit" value="Submit"></input>
          </form>
        </div>
      </main>
    </div>
  );
}
