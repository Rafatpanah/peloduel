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
        <h1 className={styles.title}>PeloDuel</h1>
        <p className={styles.description2}>
          friendly(ish) Peloton competitions with your community
        </p>
        <br></br>
        <Link href="/login">
          <a>Login</a>
        </Link>
      </main>
    </div>
  );
}
