import Link from "next/link";
import Head from "next/head";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { withSession } from "../../lib/session";
import { readDates } from "../../lib/challenge-dates";
import { css } from "@emotion/react";

export const getServerSideProps = withSession(async (_context, session) => ({
  props: { userId: session.user_id },
}));

export default function HomeApp({ userId }) {
  const router = useRouter();
  const [dateRange, setDateRange] = useState(null);
  const [error, setError] = useState("");
  const timeZoneName = Intl.DateTimeFormat().resolvedOptions().timeZone;

  useEffect(() => {
    let active = true;
    readDates(userId)
      .then((range) => {
        if (active && range?.start && range?.end) setDateRange(range);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  async function handleSubmit() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      await router.push("/login");
    } catch {
      setError("Logout did not finish. Please try again.");
    }
  }

  return (
    <div>
      <Head>
        <title>Logged in Home</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          min-height: 80vh;
        `}
      >
        <button
          css={css`
            font-size: min(4vw, 16px);
            margin: 30px 0 10px 0;
            padding: 10px;
            border: 0;
            border-radius: 5px;
            color: white;
            background-color: #2e6bbb;
          `}
          onClick={handleSubmit}
        >
          Logout
        </button>
        {error && <p role="alert">{error}</p>}
        <ul
          css={css`
            display: flex;
            flex-direction: column;
            /* align-items: center; */
            margin: 20px;
            list-style-type: circle;
            & > li {
              margin: 10px 0 10px 0;
            }
            & > div :first-of-type {
              margin: 10px 0 20px 0;
            }
            & > div > li {
              margin: 10px 0 10px 0;
            }
          `}
        >
          {dateRange ? (
            <>
              <li>
                <Link
                  href={{
                    pathname: "/app/challenge",
                    query: { start: dateRange.start, end: dateRange.end },
                  }}
                >
                  Challenge{" "}
                  {dateRange.start
                    ? "(" +
                      new Date(dateRange.start * 1000).toLocaleString("en-US", {
                        dateStyle: "short",
                        // timeStyle: "short",
                        // hourCycle: "h12",
                        timeZone: timeZoneName,
                      }) +
                      " to " +
                      new Date(dateRange.end * 1000).toLocaleString("en-US", {
                        dateStyle: "short",
                        // timeStyle: "short",
                        // hourCycle: "h12",
                        timeZone: timeZoneName,
                      }) +
                      ")"
                    : null}
                </Link>
              </li>
              <li
                css={css`
                  margin: 10px 0 10px 0;
                `}
              >
                <Link href="/app/set_challenge_dates">
                  Edit Challenge Dates
                </Link>
              </li>
            </>
          ) : (
            <li>
              <Link href="/app/set_challenge_dates">Set Challenge Dates</Link>
            </li>
          )}
          <li>
            <Link href="/app/personal_stats">Individual Workout Details</Link>
          </li>
          <li>
            <Link href="/app/comparison_stats">
              Workout Comparison Between Users
            </Link>
          </li>
        </ul>
      </main>
    </div>
  );
}
