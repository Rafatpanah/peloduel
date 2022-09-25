import Head from "next/head";
import Image from "next/image";
import { useEffect } from "react";
import { css, cx } from "@emotion/css";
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
        className={css`
          padding: 10px;
        `}
      >
        <h2>TBD!</h2>
        <p
          className={css`
            position: relative;
          `}
        >
          I&apos;ll keep this updated with things that are being worked and
          future items.
        </p>
      </main>
    </div>
  );
}
