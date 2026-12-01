import Head from "next/head";
import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { withSession } from "../../lib/session";
import { mapConcurrent, PelotonError } from "../../lib/peloton";
import { indexToColor } from "../../components/util";
import { css } from "@emotion/react";
import Calendar from "../../components/Calendar";

export const getServerSideProps = withSession(
  async (_context, session, api) => {
    const today = new Date().toISOString().slice(0, 10);
    const users = await api.users(session.user_id);
    const calendarList = await mapConcurrent(users, async (user) => {
      const load = () => api.calendar(user.id);
      const result =
        user.id === session.user_id
          ? await load()
          : await api.optional(load, { months: [] });
      if (!Array.isArray(result.months)) throw new PelotonError(502);
      return { months: result.months };
    });
    return {
      props: {
        allData: {
          today,
          userInfo: users.map(({ id, username, image_url }) => ({
            id,
            username,
            image_url,
          })),
          calendarList,
        },
      },
    };
  }
);

export default function Home({ allData: { userInfo, calendarList, today } }) {
  const [selectedUsers, setSelectedUsers] = useState(() =>
    userInfo.map(() => true)
  );
  const visibleUsers = userInfo.flatMap((_, index) =>
    selectedUsers[index] ? [index] : []
  );
  const handleUserGroupToggle = ({ status }) =>
    setSelectedUsers(userInfo.map(() => status));
  const handleUserToggle = ({ status, username }) =>
    setSelectedUsers((previous) =>
      previous.map((selected, index) =>
        userInfo[index].username === username ? status : selected
      )
    );

  return (
    <div>
      <Head>
        <title>Active Days Calendar</title>
        <meta name="description" content="Track Peloton Stats" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main
        css={css`
          display: flex;
          flex-direction: column;
          text-align: center;
          align-content: center;
        `}
      >
        <p
          css={css`
            font-size: min(5vw, 20px);
          `}
        >
          Look at everyone&apos;s active days in one place!
        </p>
        <div
          css={css`
            padding: 20px;
          `}
        >
          <Link
            href="/app"
            css={css`
              font-size: min(4vw, 16px);
              color: blue;
            `}
          >
            Home
          </Link>
        </div>
        <div>
          <h1>Active Days Calendar</h1>
          {/* <ul
            css={css`
              padding: 0;
            `}
          >
            {userInfo.map((user, index) => (
              <li
                key={index}
                css={css`
                  list-style: none;
                  padding: 0;
                  font-size: min(2.8vw, 16px);
                  color: ${indexToColor(index)};
                `}
              >
                {user.username}
              </li>
            ))}
          </ul> */}
          <div
            css={css`
              border: solid;
              border-radius: 15px;
              padding: 10px;
              font-size: min(4vw, 16px);
              margin: 0 auto;
              width: min(400px, 90%);
            `}
          >
            <label>Select Users to Display</label>
            <form>
              <div
                css={css`
                  & > input {
                    appearance: none;
                    background-color: transparent;
                    border: 2px solid #1a1a1a;
                    border-radius: 15px;
                    box-sizing: border-box;
                    color: #3b3b3b;
                    cursor: pointer;
                    display: inline-block;
                    font-family:
                      Roobert,
                      -apple-system,
                      BlinkMacSystemFont,
                      "Segoe UI",
                      Helvetica,
                      Arial,
                      sans-serif,
                      "Apple Color Emoji",
                      "Segoe UI Emoji",
                      "Segoe UI Symbol";
                    font-size: min(2.3vw, 16px);
                    font-weight: 600;
                    line-height: normal;
                    margin: 5px;
                    min-height: min(6vw, 30px);
                    min-width: 0;
                    outline: none;
                    padding: min(1vw, 10px);
                    text-align: center;
                    text-decoration: none;
                    transition: all 300ms cubic-bezier(0.23, 1, 0.32, 1);
                    user-select: none;
                    -webkit-user-select: none;
                    touch-action: manipulation;
                    will-change: transform;
                    :hover {
                      color: #fff;
                      background-color: #1a1a1a;
                      box-shadow: rgba(0, 0, 0, 0.25) 0 8px 15px;
                      transform: translateY(-2px);
                    }
                    :active {
                      box-shadow: none;
                      transform: translateY(0);
                    }
                  }
                `}
              >
                <input
                  type="button"
                  value="Unselect All"
                  onClick={(event) =>
                    handleUserGroupToggle({
                      status: false,
                    })
                  }
                ></input>
                <input
                  type="button"
                  value="Select All"
                  onClick={(event) =>
                    handleUserGroupToggle({
                      status: true,
                    })
                  }
                ></input>
              </div>
              {userInfo.map((user, user_index) => (
                <div
                  key={user.username}
                  css={css`
                    & > label > input {
                      display: inline-block;
                      vertical-align: middle;
                      margin: 2px;
                      width: 1.5rem;
                      height: 1.5rem;
                      color: dodgerblue;
                      vertical-align: middle;
                      appearance: none;
                      background: none;
                      border: 0;
                      outline: 0;
                      flex-grow: 0;
                      border-radius: 50%;
                      background-color: #ffffff;
                      transition: background 300ms;
                      cursor: pointer;
                      ::before {
                        content: "";
                        color: transparent;
                        display: block;
                        width: inherit;
                        height: inherit;
                        border-radius: inherit;
                        border: 0;
                        background-color: transparent;
                        background-size: contain;
                        box-shadow: inset 0 0 0 1px #ccd3d8;
                      }
                      :checked {
                        background-color: currentcolor;
                      }
                      :checked::before {
                        box-shadow: none;
                        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E %3Cpath d='M15.88 8.29L10 14.17l-1.88-1.88a.996.996 0 1 0-1.41 1.41l2.59 2.59c.39.39 1.02.39 1.41 0L17.3 9.7a.996.996 0 0 0 0-1.41c-.39-.39-1.03-.39-1.42 0z' fill='%23fff'/%3E %3C/svg%3E");
                      }
                    }
                    & > label > div {
                      display: inline-block;
                      vertical-align: middle;
                      margin: auto 0 auto 10px;
                      & > * {
                        position: relative;
                        margin: auto;
                      }
                    }
                  `}
                >
                  <label>
                    <input
                      id={user.username}
                      type="checkbox"
                      checked={selectedUsers[user_index]}
                      style={{ color: indexToColor(user_index) }}
                      onChange={(event) =>
                        handleUserToggle({
                          status: event.target.checked,
                          username: user.username,
                        })
                      }
                    ></input>
                    <div style={{ color: indexToColor(user_index) }}>
                      {user.username}
                    </div>

                    <div>
                      <Image
                        src={user.image_url || "/img/User.png"}
                        unoptimized
                        alt={user.username}
                        width={35}
                        height={35}
                      />
                    </div>
                  </label>
                </div>
              ))}
            </form>
          </div>
          <Calendar
            {...{
              margin: { top: 30, right: 20, bottom: 30, left: 20 },
              totalWidth: 800,
              totalHeight: 180,
              today,
              userOrder: visibleUsers,
              data: visibleUsers.map((index) => calendarList[index]),
            }}
          />
        </div>
      </main>
    </div>
  );
}
