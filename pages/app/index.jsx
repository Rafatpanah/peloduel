import Link from "next/link";
import Head from "next/head";
import styles from "../../styles/Home.module.css";
import React, { useRef, useState, useEffect } from "react";
import TagManager from "react-gtm-module";
import NProgress from "nprogress";
import { useRouter } from "next/router";

export default function Home(props) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
  });
  const router = useRouter();

  const handleSubmit = async (event) => {
    NProgress.start();
    event.preventDefault();

    const userLogout = await fetch("/api/auth/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: null,
    }).then((response) => response.json());

    NProgress.done();
    console.log(userLogout);
    userLogout.error === false
      ? router.push("/login")
      : console.log("logout failed");
  };

  let doesDBExist = false;
  const checkIfDBExists = async ({ dbname }) =>
    await indexedDB
      .databases()
      .then((databases) => databases.map((db) => db.name).includes(dbname));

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

    console.log("update");
    doesDBExist = indexedDB.databases().then((databases) => {
      return databases.map((db) => db.name).includes("person");
    });
    console.log("doesDBExist inside", doesDBExist);

    console.log("doesDBExist2", checkIfDBExists({ dbname: "person" }));
  }, []);
  console.log("doesDBExist", doesDBExist);

  // const dbName = "TestDatabase";
  // const isExisting = async () =>
  //   (await indexedDB.databases()).map((db) => db.name).includes(dbName);
  // console.log("db exists?", isExisting);
  // console.log(isExisting());

  // const request = window.indexedDB.open("MyTestDatabase", 1);

  if (typeof window !== "undefined") {
    console.log("You are on the browser");

    // const indexedDB =
    //   window.indexedDB ||
    //   window.mozIndexedDB ||
    //   window.webkitIndexedDB ||
    //   window.msIndexedDB ||
    //   window.shimIndexedDB;

    // if (!indexedDB) {
    //   console.log("IndexedDB could not be found in this browser.");
    // }

    // const request = indexedDB.open("CarsDatabase", 1);

    // request.onerror = function (event) {
    //   console.error("An error occurred with IndexedDB");
    //   console.error(event);
    // };

    // //https://dev.to/alexeagleson/how-to-use-indexeddb-to-store-data-for-your-web-application-in-the-browser-1o90
    // request.onupgradeneeded = function () {
    //   //1
    //   const db = request.result;

    //   //2
    //   const store = db.createObjectStore("cars", { keyPath: "id" });

    //   //3
    //   store.createIndex("cars_colour", ["colour"], { unique: false });

    //   // 4
    //   store.createIndex("colour_and_make", ["colour", "make"], {
    //     unique: false,
    //   });
    // };

    // request.onsuccess = function () {
    //   console.log("Database opened successfully");

    //   const db = request.result;

    //   // 1
    //   const transaction = db.transaction("cars", "readwrite");

    //   //2
    //   const store = transaction.objectStore("cars");
    //   const colourIndex = store.index("cars_colour");
    //   const makeModelIndex = store.index("colour_and_make");

    //   //3
    //   store.put({ id: 1, colour: "Red", make: "Toyota" });
    //   store.put({ id: 2, colour: "Red", make: "Kia" });
    //   store.put({ id: 3, colour: "Blue", make: "Honda" });
    //   store.put({ id: 4, colour: "Silver", make: "Subaru" });

    //   //4
    //   const idQuery = store.get(4);
    //   const colourQuery = colourIndex.getAll(["Red"]);
    //   const colourMakeQuery = makeModelIndex.get(["Blue", "Honda"]);

    //   // 5
    //   idQuery.onsuccess = function () {
    //     console.log("idQuery", idQuery.result);
    //   };
    //   colourQuery.onsuccess = function () {
    //     console.log("colourQuery", colourQuery.result);
    //   };
    //   colourMakeQuery.onsuccess = function () {
    //     console.log("colourMakeQuery", colourMakeQuery.result);
    //   };

    //   // 6
    //   transaction.oncomplete = function () {
    //     db.close();
    //   };
    // };

    // const doesDBExist = indexedDB.databases().then((databases) => {
    //   // console.log(databases);
    //   // console.log(databases.map((db) => db.name).includes("person"));
    //   return databases.map((db) => db.name).includes("person");
    // });
    // console.log(doesDBExist);

    // const checkIfDBExists = async ({ dbname }) =>
    //   await indexedDB
    //     .databases()
    //     .then((databases) => databases.map((db) => db.name).includes(dbname));

    // console.log(
    //   "doesDBExist",
    //   Promise.all([checkIfDBExists({ dbname: "person" })])
    // );

    // const doesDBExist = Promise.all([checkIfDBExists({ dbname: "person" })]);

    // console.log("doesDBExist2", doesDBExist);

    // let db;
    // let version = 1;
    // const request = window.indexedDB.open("person", version);
    // request.onerror = () => console.log("asdf");
    // request.onsuccess = () => {
    //   db = request.result;
    //   console.log("sdf", db);
    // };
  } else {
    console.log("You are on the server");
  }

  return (
    <div className={styles.container}>
      <Head>
        <title>Logged in Home</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className={styles.main}>
        <h1 className={styles.title}>PeloDuel</h1>
        <br></br>
        <br></br>
        <button
          onClick={(event) => {
            handleSubmit(event);
          }}
        >
          Logout
        </button>
        <ul>
          <li>
            <Link href="/app/challenge">
              <a>Challenge (August-November)</a>
            </Link>
          </li>
          <br></br>
          <li>
            <Link href="/app/personal_stats">
              <a>Individual Workout Details</a>
            </Link>
          </li>
          <br></br>
          <li>
            <Link href="/app/comparison_stats">
              <a>Workout Comparison Between Users</a>
            </Link>
          </li>
          <br></br>
        </ul>
      </main>
    </div>
  );
}
