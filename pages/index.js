import Link from "next/link";
import Head from "next/head";
import Image from "next/image";
import styles from "../styles/Home.module.css";
import React, { useRef, useState, useEffect } from "react";
import TagManager from "react-gtm-module";

export default function Home(props) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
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
          friendly<i>(ish)</i> Peloton competitions with your community
        </p>
        <br></br>
        <Link href="/login">
          <a>
            <b>Login</b>
          </a>
        </Link>
        <br></br>
        <p>Features</p>
        <ul>
          <li>Challenge your friends to competitions</li>
          <li>Compare your workout to friends that did the same workout</li>
          <li>Compare any two workouts between friends</li>
          <li>Compare any workout to a past workout</li>
        </ul>
        <br></br>
        <p>Example of comparing your workout data:</p>
        <Image
          src={"/img/comparison_example_crop.png"}
          alt={"comparison_example"}
          width={1417 * 0.5}
          height={878 * 0.5}
        />
      </main>
    </div>
  );
}
