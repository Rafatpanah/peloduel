import Link from "next/link";
import Head from "next/head";
import Image from "next/image";
import { useEffect } from "react";
import TagManager from "react-gtm-module";
// import { css, cx } from "@emotion/css";
import { css } from "@emotion/react";

export async function getServerSideProps(context) {
  return {
    props: {}, // will be passed to the page component as props
  };
}

export default function Home(props) {
  useEffect(() => {
    TagManager.initialize({ gtmId: "G-34H1NN0W0K" });
  });
  return (
    <div>
      <Head>
        <title>Home</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
        `}
      >
        <h2
          css={css`
            font-size: 30px;
            padding: 20px;
            margin: 0;
          `}
        >
          What is PeloDuel?
        </h2>
        <p
          css={css`
            margin: 0;
            padding: 10px;
            line-height: 1.5;
            font-size: 1rem;
            text-align: center;
          `}
        >
          friendly<i>(ish)</i> Peloton competitions with your community
        </p>
        <Link href="/login">
          <a
            css={css`
              color: blue;
              padding: 10px;
              :hover {
                color: blueviolet;
              }
            `}
          >
            <b>Login To Compete with Your Community</b>
          </a>
        </Link>

        <p
          css={css`
            font-size: 20px;
            text-align: center;
            margin: 0;
            padding: 0;
            padding-top: 40px;
          `}
        >
          Features
        </p>
        <ul
          css={css`
            list-style-type: circle;
          `}
        >
          <li>Challenge your friends to competitions</li>
          <li>Compare your workout to friends that did the same workout</li>
          <li>Compare any two workouts between friends</li>
          <li>Compare any workout to a past workout</li>
          <li>This is a work in progress, things might break</li>
          <li>
            Send feedback to PeloDuel@gmail.com
            {/* {" "}<a href="mailto: PeloDuel@gmail.com">PeloDuel@gmail.com</a> */}
          </li>
        </ul>
        <p
          css={css`
            font-size: 18px;
            text-align: center;
            margin: 0;
            padding: 10px;
            padding-top: 50px;
          `}
        >
          <b>Example challenge summary:</b>
        </p>
        <Image
          src={"/img/challenge_summary.png"}
          alt={"challenge_summary"}
          width={1174 * 0.5}
          height={1105 * 0.5}
        />

        <p
          css={css`
            font-size: 18px;
            text-align: center;
            margin: 0;
            padding: 10px;
            padding-top: 50px;
          `}
        >
          <b>Example of comparing your workout data:</b>
        </p>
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
