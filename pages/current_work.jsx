/** @jsxImportSource @emotion/react */

import Head from "next/head";
import Image from "next/image";
import { useEffect } from "react";
// import { css, cx } from "@emotion/css";
import { css } from "@emotion/react";
import TagManager from "react-gtm-module";

export default function Home(props) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
  });
  return (
    <div>
      <Head>
        <title>Future Features</title>
        <meta name="future features" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 10px;
        `}
      >
        <p
          css={css`
            position: relative;
          `}
        >
          I&apos;ll keep this updated with things that are being worked and
          future items.
        </p>

        <h2>Known Issues</h2>
        <ul
          css={css`
            list-style-type: circle;
          `}
        >
          <li>
            Making the whole website look prettier (just learning CSS now)
          </li>
        </ul>
        <h2>Future Work</h2>
        <ul
          css={css`
            list-style-type: circle;
          `}
        >
          <li>
            Creating a limit for number of users shown at once on the challenge
            page
          </li>
          <li>Making users to show saved between logins for a given user</li>
          <li>Caching previous workouts for faster load times</li>
          <li>Convert to TypeScript</li>
        </ul>
      </main>
    </div>
  );
}
