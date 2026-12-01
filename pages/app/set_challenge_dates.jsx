import Head from "next/head";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { withSession } from "../../lib/session";
import { dateInput, readDates, saveDates } from "../../lib/challenge-dates";
import { css } from "@emotion/react";

export const getServerSideProps = withSession(async (_context, session) => ({
  props: { userId: session.user_id },
}));

export default function ChallengeDates({ userId }) {
  const router = useRouter();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    readDates(userId)
      .then((range) => {
        if (active && range?.start && range?.end) {
          setStart(dateInput(range.start));
          setEnd(dateInput(range.end));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!start || !end || start > end) return;
    const range = {
      start: new Date(start + "T00:00:00").getTime() / 1000,
      end: new Date(end + "T00:00:00").getTime() / 1000,
    };
    try {
      await saveDates(userId, range.start, range.end);
      const response = await fetch("/api/auth/modifyJWT", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dbFound: true }),
      });
      if (response.status === 401) return router.push("/login");
      if (!response.ok) throw new Error();
      await router.push({ pathname: "/app/challenge", query: range });
    } catch {
      setError("Could not save the challenge dates. Please try again.");
    }
  }

  return (
    <div>
      <Head>
        <title>Set Challenge Dates</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          min-height: 80vh;
          text-align: center;
          padding: 20px;
        `}
      >
        <Link href="/app">Home</Link>
        <p>Set the date range for your challenge</p>

        {error && <p role="alert">{error}</p>}
        <div>
          <form
            css={css`
              & > div {
                padding: 10px;
              }
            `}
            onSubmit={handleSubmit}
          >
            <div>
              <label>
                Start Date:&nbsp;
                <input
                  type="date"
                  required
                  value={start}
                  onChange={(event) => setStart(event.target.value)}
                />
              </label>
            </div>
            <div>
              <label>
                End Date:&nbsp;
                <input
                  type="date"
                  required
                  min={start || undefined}
                  value={end}
                  onChange={(event) => setEnd(event.target.value)}
                />
              </label>
            </div>
            <div>
              <input
                css={css`
                  margin: 10px;
                  color: white;
                  background-color: #2e6bbb;
                  font-size: min(4vw, 16px);
                  padding: 10px;
                  border: solid;
                  border-radius: 10px;
                  border-width: 1px;
                  :hover {
                    background-color: darkblue;
                  }
                `}
                type="submit"
                value="Submit"
              ></input>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
