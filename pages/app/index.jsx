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
