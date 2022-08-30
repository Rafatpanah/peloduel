import Link from "next/link";
import Head from "next/head";
import styles from "../styles/Home.module.css";
import React, { useRef, useState, useEffect } from "react";
import TagManager from "react-gtm-module";

export default function Home(props) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-YDYLK99FDH" });
  });
  return (
    <div className={styles.container}>
      <Head>
        <title>Home</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className={styles.main}>
        <h1 className={styles.title}>Pelotrack</h1>
        <br></br>
        <ul>
          <li>Generic (no login) Links</li>
          <li>
            <Link href="/archive/challenge_2">
              <a>Challenge 1 (July-November)</a>
            </Link>
          </li>
          <br></br>
          <li>
            <Link href="/archive/challenge_3">
              <a>Challenge 2 (August-November)</a>
            </Link>
          </li>
          <br></br>
          <li>
            <Link href="/archive/personal_stats">
              <a>Individual Workout Details</a>
            </Link>
          </li>
          <br></br>
          <li>
            <Link href="/archive/comparison_stats">
              <a>Workout Comparison</a>
            </Link>
          </li>
          <br></br>
          <br></br>
          <li>Login to get your data</li>
          <li>
            <Link href="/login">
              <a>Login</a>
            </Link>
          </li>
        </ul>
      </main>
    </div>
  );
}
