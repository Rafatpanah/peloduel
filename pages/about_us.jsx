/** @jsxImportSource @emotion/react */

import Head from "next/head";
import Image from "next/image";
import { useEffect } from "react";
import TagManager from "react-gtm-module";
// import { css, cx } from "@emotion/css";
import { css } from "@emotion/react";

export default function Home(props) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
  });
  return (
    <div>
      <Head>
        <title>About Us</title>
        <meta name="about us" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main
        css={css`
          padding: 20px;
        `}
      >
        <h2>Who am I?</h2>
        <p>
          Hi! I&apos;m Ramin Rafatpanah. I started this project as a way to keep
          track of friendly challenges. Soon I found there were no good ways to
          compare your workouts to to a friends or even your own data to a
          previous workout. This project is a hobby to learn about web
          development. Hope you enjoy!
        </p>
        <h2>Beta Testing</h2>
        <p>
          This is very much a work in progress. Things might break at anytime!
          Feedback is welcome! Send feedback to PeloDuel@gmail.com.
        </p>
      </main>
    </div>
  );
}
