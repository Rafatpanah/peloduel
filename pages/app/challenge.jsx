import Head from "next/head";
import Image from "next/image";
import * as d3 from "d3";
import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import {
  indexToColor,
  stringToColor,
  capitalizeFirstLetter,
} from "../../components/util";
import { withSession } from "../../lib/session";
import { mapConcurrent } from "../../lib/peloton";
import { css } from "@emotion/react";

export const getServerSideProps = withSession(
  async ({ query }, session, api) => {
    const start = Number(query.start);
    const end = Number(query.end);
    if (
      typeof query.start !== "string" ||
      typeof query.end !== "string" ||
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start <= 0 ||
      end < start ||
      !Number.isFinite(new Date(end * 1000).getTime())
    ) {
      return {
        redirect: { permanent: false, destination: "/app/set_challenge_dates" },
      };
    }
    const dateRangeForChallenge = {
      start,
      end,
      curr: Math.floor(Date.now() / 1000),
    };
    const profiles = await api.users(session.user_id);
    const userInfo = profiles.map(({ id, username, image_url }) => ({
      id,
      username,
      image_url,
    }));
    const userWeightinKG = profiles.map((user) => ({
      weight:
        user.weight_unit === "imperial" ? user.weight / 2.20462 : user.weight,
    }));
    // The end date selected in the form is inclusive.
    const followingWorkoutList = await mapConcurrent(userInfo, (user) => {
      const load = () => api.workouts(user.id, start, end + 86400);
      return user.id === session.user_id ? load() : api.optional(load, []);
    });
    if (followingWorkoutList.every((workouts) => !workouts.length))
      return { props: { empty: true } };
    const byId = new Map(
      await mapConcurrent(followingWorkoutList.flat(), async (workout) => [
        workout.id,
        await api.optional(() => api.performance(workout.id), {}),
      ])
    );
    const allWorkoutDetails = followingWorkoutList.map((workouts) =>
      workouts.map((workout) => byId.get(workout.id))
    );

    // workout categories and different possible scale factors
    const allFitnessDisciplines = [
      { name: "cycling", scaleFactor: [1.0, 1.0, 1.0] },
      { name: "bike_bootcamp", scaleFactor: [1.0, 1.0, 1.0] },
      { name: "running", scaleFactor: [1.0, 1.0, 1.0] },
      { name: "strength", scaleFactor: [1.0, 0.75, 1.0] },
      { name: "yoga", scaleFactor: [1.0, 0.75, 1.0] },
      { name: "walking", scaleFactor: [1.0, 0.6, 1.0] },
      { name: "stretching", scaleFactor: [1.0, 0.3, 0.0] },
      { name: "meditation", scaleFactor: [1.0, 0.15, 0.0] },
    ];

    const summaryCategories = [
      "count",
      "minutes",
      "calories",
      "output",
      "output/kg",
      "distance",
    ];

    // summarize main data from different APIs
    const summaries = userInfo.map(
      ({ username, id, image_url }, user_index) => ({
        username,
        id,
        image_url,
        allWorkoutDetails: allWorkoutDetails[user_index].map(
          (singleWorkout, workout_index) => ({
            duration: followingWorkoutList[user_index][workout_index]
              .v2_total_video_watch_time_seconds
              ? Math.min(
                  followingWorkoutList[user_index][workout_index]
                    .v2_total_video_watch_time_seconds,
                  singleWorkout.duration ?? 0
                )
              : (singleWorkout.duration ?? 0),

            summaries: singleWorkout.summaries || [],
            fitness_discipline:
              followingWorkoutList[user_index][workout_index]
                .fitness_discipline,
            created_at:
              followingWorkoutList[user_index][workout_index].created_at,
            id: followingWorkoutList[user_index][workout_index].id,
            name: followingWorkoutList[user_index][workout_index].name,
          })
        ),
      })
    );

    // report by discipline
    const reportByFitnessDiscipline = summaries.map((user, user_index) =>
      allFitnessDisciplines.reduce((userSummary, fitnessDiscipline) => {
        return (userSummary = [
          ...userSummary,
          {
            display_name: fitnessDiscipline.name,
            count: user.allWorkoutDetails.reduce((counter, singleWorkout) => {
              return singleWorkout.fitness_discipline === fitnessDiscipline.name
                ? counter + 1
                : counter;
            }, 0),
            minutes: user.allWorkoutDetails.reduce((counter, singleWorkout) => {
              return singleWorkout.fitness_discipline === fitnessDiscipline.name
                ? counter + Math.round(singleWorkout.duration / 60)
                : counter;
            }, 0),
            calories: user.allWorkoutDetails.reduce(
              (counter, singleWorkout) => {
                return singleWorkout.fitness_discipline ===
                  fitnessDiscipline.name
                  ? counter +
                      (singleWorkout.summaries.find(
                        (e) =>
                          e.display_name === "Total Calories" ||
                          e.display_name === "Calories"
                      )?.value ?? 0)
                  : counter;
              },
              0
            ),
            output: user.allWorkoutDetails.reduce((counter, singleWorkout) => {
              return singleWorkout.fitness_discipline === fitnessDiscipline.name
                ? counter +
                    (singleWorkout.summaries.find(
                      (e) => e.display_name === "Total Output"
                    )?.value ?? 0)
                : counter;
            }, 0),
            "output/kg":
              userWeightinKG[user_index].weight === 0
                ? 0
                : user.allWorkoutDetails.reduce((counter, singleWorkout) => {
                    return singleWorkout.fitness_discipline ===
                      fitnessDiscipline.name
                      ? counter +
                          (singleWorkout.summaries.find(
                            (e) => e.display_name === "Total Output"
                          )?.value ?? 0) /
                            userWeightinKG[user_index].weight
                      : counter;
                  }, 0),
            distance: user.allWorkoutDetails.reduce(
              (counter, singleWorkout) => {
                return singleWorkout.fitness_discipline ===
                  fitnessDiscipline.name
                  ? counter +
                      Math.round(
                        (singleWorkout.summaries.find(
                          (e) => e.display_name === "Distance"
                        )?.value ?? 0) * 10
                      ) /
                        10
                  : counter;
              },
              0
            ),
          },
        ]);
      }, [])
    );

    // report totals with possible scale factors
    const reportByTotal = reportByFitnessDiscipline.map((user, user_index) =>
      allFitnessDisciplines[0].scaleFactor.map((e, scale_factor_index) => ({
        display_name: "total " + (scale_factor_index + 1),
        count: user.reduce(
          (count, fitnessDiscipline) =>
            (count = count + fitnessDiscipline.count),
          0
        ),
        minutes: Math.round(
          user.reduce(
            (count, fitnessDiscipline, fitnessDiscipline_index) =>
              (count =
                count +
                fitnessDiscipline.minutes *
                  allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                    scale_factor_index
                  ]),
            0
          )
        ),
        calories: Math.round(
          user.reduce(
            (count, fitnessDiscipline, fitnessDiscipline_index) =>
              (count =
                count +
                fitnessDiscipline.calories *
                  allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                    scale_factor_index
                  ]),
            0
          )
        ),
        output: Math.round(
          user.reduce(
            (count, fitnessDiscipline, fitnessDiscipline_index) =>
              (count =
                count +
                fitnessDiscipline.output *
                  allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                    scale_factor_index
                  ]),
            0
          )
        ),
        "output/kg": Math.round(
          user.reduce(
            (count, fitnessDiscipline, fitnessDiscipline_index) =>
              (count =
                count +
                fitnessDiscipline["output/kg"] *
                  allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                    scale_factor_index
                  ]),
            0
          )
        ),
        // "output/kg":
        //   userInfo[user_index].weight === undefined
        //     ? 0
        //     : Math.round(
        //         user.reduce(
        //           (count, fitnessDiscipline, fitnessDiscipline_index) =>
        //             (count =
        //               userInfo[user_index].weight_unit === "imperial"
        //                 ? count +
        //                   (fitnessDiscipline.output *
        //                     allFitnessDisciplines[fitnessDiscipline_index]
        //                       .scaleFactor[scale_factor_index]) /
        //                     (userInfo[user_index].weight / 2.20462)
        //                 : count +
        //                   (fitnessDiscipline.output *
        //                     allFitnessDisciplines[fitnessDiscipline_index]
        //                       .scaleFactor[scale_factor_index]) /
        //                     userInfo[user_index].weight),
        //           0
        //         )
        //       ),
        distance: Math.round(
          user.reduce(
            (count, fitnessDiscipline, fitnessDiscipline_index) =>
              (count =
                count +
                fitnessDiscipline.distance *
                  allFitnessDisciplines[fitnessDiscipline_index].scaleFactor[
                    scale_factor_index
                  ]),
            0
          )
        ),
      }))
    );

    // all activity list to display
    const activityList = summaries.map((user) => ({
      username: user.username,
      allWorkoutDetails:
        user.allWorkoutDetails.length > 0
          ? user.allWorkoutDetails.map((singleWorkout) => [
              {
                display_name: "Date",
                value: new Date(singleWorkout.created_at * 1000).toLocaleString(
                  "en-US",
                  {
                    // dateStyle: "short",
                    // timeStyle: "short",
                    // hourCycle: "h24",
                    month: "numeric",
                    day: "numeric",
                    timeZone: "America/New_York",
                  }
                ),
                //.slice(0, 9)
              },
              {
                display_name: "Name",
                value: singleWorkout.name.replace(/workout/gi, ""),
              },
              {
                display_name: "Duration (min)",
                value: Math.round(singleWorkout.duration / 60),
              },
              {
                display_name: "Output (kJ)",
                value:
                  singleWorkout.summaries.find(
                    (summary) => summary.display_name === "Total Output"
                  )?.value ?? "-",
              },
              {
                display_name: "Distance (mi)",
                value:
                  singleWorkout.summaries.find(
                    (summary) => summary.display_name === "Distance"
                  )?.value ?? "-",
              },
              {
                display_name: "Calories (kcal)",
                value:
                  singleWorkout.summaries.find(
                    (summary) =>
                      summary.display_name === "Total Calories" ||
                      summary.display_name === "Calories"
                  )?.value ?? "-",
              },
            ])
          : [
              [
                {
                  display_name: "Date",
                  value: "",
                },
                {
                  display_name: "Name",
                  value: "",
                },
                {
                  display_name: "Duration (min)",
                  value: "",
                },
                {
                  display_name: "Output (kJ)",
                  value: "",
                },
                {
                  display_name: "Distance (mi)",
                  value: "",
                },
                {
                  display_name: "Calories (kcal)",
                  value: "",
                },
              ],
            ],
    }));

    const allData = {
      dateRangeForChallenge,
      allFitnessDisciplines,
      reportByFitnessDiscipline,
      reportByTotal,
      summaryCategories,
      activityList,
      userInfo,
      // followingWorkoutList,
      // allWorkoutDetails,
    };
    return {
      props: {
        allData,
      }, // will be passed to the page component as props
    };
  }
);

export default function Challenge(props) {
  if (props.empty) return <section><h1>User Challenge</h1><p>No workouts in this date range.</p><Link href="/app/set_challenge_dates">Edit challenge dates</Link></section>;
  return <ChallengeReport {...props} />;
}

function ChallengeReport({
  allData: {
    dateRangeForChallenge,
    allFitnessDisciplines,
    reportByFitnessDiscipline,
    reportByTotal,
    summaryCategories,
    activityList,
    userInfo,
    // followingWorkoutList,
    // allWorkoutDetails,
  },
}) {

  // console.log(reportByFitnessDiscipline);
  // console.log(reportByTotal);
  // console.log("activityList", activityList);

  const timeZoneName = "America/New_York";

  // calculate days elapsed / days remaining for the challenge
  const dateDelta = {
    start: Math.round(
      (dateRangeForChallenge.curr - dateRangeForChallenge.start) /
        (1 * 60 * 60 * 24)
    ),
    end: Math.round(
      (dateRangeForChallenge.end - dateRangeForChallenge.curr) /
        (1 * 60 * 60 * 24)
    ),
  };

  const [selectedUsers, setSelectedUsers] = useState(() => userInfo.map(() => true));
  const visibleUsers = userInfo.flatMap((_, index) => selectedUsers[index] ? [index] : []);
  const userColors = userInfo.map(user => stringToColor(user.username));
  const handleUserGroupToggle = ({ status }) => setSelectedUsers(userInfo.map(() => status));
  const handleUserToggle = ({ status, username }) => setSelectedUsers(previous =>
    previous.map((selected, index) => userInfo[index].username === username ? status : selected));
  const reportByDelta = reportByTotal[0].map((_, scale) => Object.fromEntries(
    summaryCategories.map(category => {
      const ranked = visibleUsers.map(index => ({
        username: userInfo[index].username,
        value: reportByTotal[index][scale][category],
      })).sort((a, b) => b.value - a.value);
      const best = ranked[0];
      return [category, { delta: (best?.value ?? 0) - (ranked[1]?.value ?? 0),
        leader: best?.value ? best.username : null }];
    })
  ));
  const [barChartData, setBarChartData] = useState(() => ({
    plot_key: 2,
  }));
  const [activityListData, setActivityListData] = useState(() => ({
    plot_key: 0,
  }));
  const [summaryCategoriesTable, setSummaryCategoriesTable] = useState(() => ({
    plot_key: 1,
  }));
  const [totalScaleFactor, setTotalScaleFactor] = useState(() => ({
    plot_key: 2,
  }));

  const xAxisBarRef = useRef(null);
  const yAxisBarRef = useRef(null);

  // d3 bar chart
  const barChartYMax = Math.max(
    ...reportByTotal.map((user, user_index) =>
      selectedUsers[user_index]
        ? user[totalScaleFactor.plot_key][
            summaryCategories[barChartData.plot_key]
          ]
        : 0
    )
  );

  const marginBar = { top: 20, right: 15, bottom: 40, left: 45 };
  const widthBar = 350 - marginBar.left - marginBar.right;
  const heightBar = 250 - marginBar.top - marginBar.bottom;
  let xScaleBar = d3
    .scaleBand()
    .domain(
      visibleUsers.map(
        (user_index) => userInfo[user_index].username
      )
    )
    .range([0, widthBar]);
  let yScaleBar = d3
    .scaleLinear()
    .domain([0, barChartYMax])
    .range([heightBar, 0]);

  useEffect(() => {
    if (xAxisBarRef.current) {
      let xAxisBar = d3.axisBottom().scale(xScaleBar);
      d3.select(xAxisBarRef.current)
        .call(xAxisBar)
        .selectAll("text")
        .attr("transform", "translate(0,5)rotate(-10)")
        .style("text-anchor", "middle")
        .style("font-size", 7);
    }

    if (yAxisBarRef.current) {
      let yAxisBar = d3.axisLeft().scale(yScaleBar);
      d3.select(yAxisBarRef.current).call(yAxisBar);
    }
  }, [xScaleBar, yScaleBar]);

  return (
    <div>
      <Head>
        <title>User Challenge</title>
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
        <p
          css={css`
            font-style: italic;
            font-size: min(5vw, 20px);
            padding: 20px;
          `}
        >
          The friends that you are following will automatically be added here.
          You can remove any individual from the summary via the toggle below.
          Set a competition date range and may the best competitor win!
        </p>
        <div>
          <Link href="/app/set_challenge_dates"
              css={css`
                font-size: min(3vw, 16px);
              `}
            >
              Edit Challenge Dates
            </Link>
        </div>
        <div
          css={css`
            & > p {
              margin: 10px;
            }
          `}
        >
          <p
            css={css`
              font-size: min(3vw, 16px);
            `}
          >
            {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                // timeStyle: "short",
                // hourCycle: "h12",
                timeZone: timeZoneName,
              }
            )}{" "}
            to{" "}
            {new Date(dateRangeForChallenge.end * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                // timeStyle: "short",
                // hourCycle: "h12",
                timeZone: timeZoneName,
              }
            )}
          </p>
          <p
            css={css`
              font-size: min(4vw, 20px);
            `}
          >
            <b>
              {dateDelta.start} days elapsed |{" "}
              {dateDelta.end < 0
                ? `ended ${Math.abs(dateDelta.end)} days ago`
                : `${dateDelta.end} days remaining`}
            </b>
          </p>

          <p
            css={css`
              font-size: min(2.5vw, 12px);
            `}
          >
            Last Updated:{" "}
            {new Date(dateRangeForChallenge.curr * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                timeStyle: "short",
                hourCycle: "h12",
                timeZone: timeZoneName,
              }
            )}
          </p>
        </div>

        <div
          css={css`
            border: solid;
            border-radius: 15px;
            padding: 10px;
            margin: 10px;
            font-size: min(4vw, 16px);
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
                  font-family: Roobert, -apple-system, BlinkMacSystemFont,
                    "Segoe UI", Helvetica, Arial, sans-serif,
                    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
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
                    -webkit-appearance: none;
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
                    onChange={(event) =>
                      handleUserToggle({
                        status: event.target.checked,
                        username: user.username,
                      })
                    }
                  ></input>
                  {user.username}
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

        <div>
          <div>
            <table
              css={css`
                font-size: min(16px, 2.3vw);
                border: solid;
                border-radius: 15px;
                border-width: 2px;
                padding: 10px;
                width: min(90%, 600px);
                margin: 20px auto;
                & > tbody > tr > td {
                  padding: 8px;
                }
                & > :is(thead, tbody) tr:nth-of-type(2n) {
                  background-color: rgba(0, 0, 0, 0.08);
                }
              `}
            >
              <caption
                css={css`
                  padding: 10px;
                `}
              >
                <b>Challenge Deltas / Leaders</b>
              </caption>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Delta</th>
                  <th>Leader</th>
                </tr>
              </thead>
              <tbody>
                {summaryCategories.map((category) => (
                  <tr key={category}>
                    <td>{category}</td>
                    <td>
                      {
                        reportByDelta[totalScaleFactor.plot_key][
                          category
                        ].delta
                      }
                    </td>
                    <td>
                      {
                        reportByDelta[totalScaleFactor.plot_key][
                          category
                        ].leader
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div
          css={css`
            margin: 30px 0 5px 0;
          `}
        >
          {summaryCategories.map((category, index) => (
            <button
              css={css`
                appearance: none;
                background-color: ${barChartData.plot_key === index
                  ? `#1a1a1a`
                  : `transparent`};
                border: 2px solid #1a1a1a;
                border-radius: 15px;
                box-sizing: border-box;
                color: ${barChartData.plot_key === index ? `#fff` : `#3b3b3b`};
                cursor: pointer;
                display: inline-block;
                font-family: Roobert, -apple-system, BlinkMacSystemFont,
                  "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji",
                  "Segoe UI Emoji", "Segoe UI Symbol";
                font-size: min(2.3vw, 16px);
                font-weight: 600;
                line-height: normal;
                margin: 0;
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
                transform: ${barChartData.plot_key === index
                  ? `translateY(-2px)`
                  : `translateY(0)`};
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
              `}
              key={category}
              onClick={(event) => {
                setBarChartData(() => ({
                  plot_key: index,
                }));
              }}
            >
              {category}
            </button>
          ))}
        </div>
        <div
          css={css`
            margin: 0 0 20px 0;
            width: min(800px, 95%);
          `}
        >
          <figure>
            <p
              css={css`
                margin: 0;
                font-size: min(6vw, 30px);
              `}
            >
              {capitalizeFirstLetter(summaryCategories[barChartData.plot_key])}{" "}
              Summary
            </p>
            <svg
              viewBox={`0 0 ${widthBar + marginBar.left + marginBar.right} ${
                heightBar + marginBar.top + marginBar.bottom
              }`}
            >
              {/* <g transform={`translate(${marginBar.left}, ${marginBar.top})`}>
                    <text
                      x={widthBar / 2}
                      y={marginBar.top}
                      text-textAnchor="middle"
                      style={{ color: userColor[0] }}
                    >
                      Title
                    </text>
                  </g> */}
              <g transform={`translate(${marginBar.left}, ${marginBar.top})`}>
                {visibleUsers.map((user_index) => (
                  <rect
                    key={user_index}
                    x={xScaleBar(userInfo[user_index].username)}
                    y={yScaleBar(
                      reportByTotal[user_index][totalScaleFactor.plot_key][
                        summaryCategories[barChartData.plot_key]
                      ]
                    )}
                    height={yScaleBar(
                      barChartYMax -
                        reportByTotal[user_index][totalScaleFactor.plot_key][
                          summaryCategories[barChartData.plot_key]
                        ]
                    )}
                    width={xScaleBar.bandwidth()}
                    fill={userColors[user_index]}
                  ></rect>
                ))}
                {visibleUsers.map((user_index) => (
                  <text
                    key={user_index}
                    className="label"
                    textAnchor="middle"
                    x={
                      xScaleBar(userInfo[user_index].username) +
                      xScaleBar.bandwidth() / 2
                    }
                    y={yScaleBar(
                      reportByTotal[user_index][totalScaleFactor.plot_key][
                        summaryCategories[barChartData.plot_key]
                      ] +
                        0.025 * barChartYMax
                    )}
                  >
                    {Math.round(
                      reportByTotal[user_index][totalScaleFactor.plot_key][
                        summaryCategories[barChartData.plot_key]
                      ]
                    )}
                  </text>
                ))}
              </g>
              <g
                ref={xAxisBarRef}
                transform={`translate(${marginBar.left}, ${
                  heightBar + marginBar.top
                })`}
              />
              <g
                ref={yAxisBarRef}
                transform={`translate(${marginBar.left}, ${marginBar.top})`}
              />
            </svg>
          </figure>
        </div>

        <div>
          <div>
            {summaryCategories.map((category, index) => (
              <button
                css={css`
                  appearance: none;
                  background-color: ${summaryCategoriesTable.plot_key === index
                    ? `#1a1a1a`
                    : `transparent`};
                  border: 2px solid #1a1a1a;
                  border-radius: 15px;
                  box-sizing: border-box;
                  color: ${summaryCategoriesTable.plot_key === index
                    ? `#fff`
                    : `#3b3b3b`};
                  cursor: pointer;
                  display: inline-block;
                  font-family: Roobert, -apple-system, BlinkMacSystemFont,
                    "Segoe UI", Helvetica, Arial, sans-serif,
                    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
                  font-size: min(2.3vw, 16px);
                  font-weight: 600;
                  line-height: normal;
                  margin: 0;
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
                  transform: ${summaryCategoriesTable.plot_key === index
                    ? `translateY(-2px)`
                    : `translateY(0)`};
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
                `}
                key={category}
                onClick={(event) => {
                  setSummaryCategoriesTable(() => ({
                    plot_key: index,
                  }));
                }}
              >
                {category}
              </button>
            ))}
          </div>
          <div>
            {allFitnessDisciplines[0].scaleFactor.map((scaleFactor, index) => (
              <button
                css={css`
                  appearance: none;
                  background-color: ${totalScaleFactor.plot_key === index
                    ? `#1a1a1a`
                    : `transparent`};
                  border: 2px solid #1a1a1a;
                  border-radius: 15px;
                  box-sizing: border-box;
                  color: ${totalScaleFactor.plot_key === index
                    ? `#fff`
                    : `#3b3b3b`};
                  cursor: pointer;
                  display: inline-block;
                  font-family: Roobert, -apple-system, BlinkMacSystemFont,
                    "Segoe UI", Helvetica, Arial, sans-serif,
                    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
                  font-size: min(2.3vw, 16px);
                  font-weight: 600;
                  line-height: normal;
                  margin: 0;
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
                  transform: ${totalScaleFactor.plot_key === index
                    ? `translateY(-2px)`
                    : `translateY(0)`};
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
                `}
                key={index}
                onClick={(event) => {
                  setTotalScaleFactor(() => ({
                    plot_key: index,
                  }));
                }}
              >
                scale factor {index + 1}
              </button>
            ))}
          </div>
          <div>
            <table
              css={css`
                display: block;
                font-size: min(16px, 2.3vw);
                border: solid;
                border-radius: 15px;
                border-width: 2px;
                padding: 2px;
                width: min(90vw, 600px);
                margin: 10px auto;
                overflow: auto;
                & > :is(thead, tbody) tr:nth-of-type(2n) {
                  background-color: rgba(0, 0, 0, 0.08);
                }
                & > thead tr th {
                  padding: 5px;
                }
                & > tbody tr td {
                  padding: 5px;
                }
              `}
            >
              <caption
                css={css`
                  font-size: min(16px, 2.3vw);
                  margin: 10px;
                `}
              >
                Total{" "}
                {capitalizeFirstLetter(
                  summaryCategories[summaryCategoriesTable.plot_key]
                )}{" "}
                by Discipline (Since{" "}
                {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
                  "en-US",
                  {
                    dateStyle: "long",
                    // timeStyle: "short",
                    hourCycle: "h12",
                    timeZone: timeZoneName,
                  }
                )}
                )
              </caption>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Factor</th>
                  {visibleUsers.map((user_index) => (
                    <th key={userInfo[user_index].username}>
                      {userInfo[user_index].username}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allFitnessDisciplines.map(
                  (fitnessDiscipline, index_fitnessDiscipline) => (
                    <tr key={index_fitnessDiscipline}>
                      <td>{fitnessDiscipline.name}</td>
                      <td>
                        {fitnessDiscipline.scaleFactor[
                          totalScaleFactor.plot_key
                        ] * 100}
                        %
                      </td>
                      {visibleUsers.map((user_index) => (
                        <td key={index_fitnessDiscipline + "-" + user_index}>
                          {Math.round(
                            reportByFitnessDiscipline[user_index][
                              index_fitnessDiscipline
                            ][
                              summaryCategories[summaryCategoriesTable.plot_key]
                            ]
                          )}
                        </td>
                      ))}
                    </tr>
                  )
                )}

                <tr>
                  <td>Total</td>
                  <td>-</td>
                  {visibleUsers.map((user_index) => (
                    <td key={user_index}>
                      {Math.round(
                        reportByTotal[user_index][totalScaleFactor.plot_key][
                          summaryCategories[summaryCategoriesTable.plot_key]
                        ]
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <p>
            Listing of all Activities (Since{" "}
            {new Date(dateRangeForChallenge.start * 1000).toLocaleString(
              "en-US",
              {
                dateStyle: "long",
                // timeStyle: "short",
                hourCycle: "h12",
                timeZone: timeZoneName,
              }
            )}
            )
          </p>
          <div>
            {userInfo.map((user, user_index) => (
              <button
                css={css`
                  appearance: none;
                  background-color: ${activityListData.plot_key === user_index
                    ? `#1a1a1a`
                    : `transparent`};
                  border: 2px solid #1a1a1a;
                  border-radius: 15px;
                  box-sizing: border-box;
                  color: ${activityListData.plot_key === user_index
                    ? `#fff`
                    : `#3b3b3b`};
                  cursor: pointer;
                  display: inline-block;
                  font-family: Roobert, -apple-system, BlinkMacSystemFont,
                    "Segoe UI", Helvetica, Arial, sans-serif,
                    "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
                  font-size: min(2.3vw, 16px);
                  font-weight: 600;
                  line-height: normal;
                  margin: 0;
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
                  transform: ${activityListData.plot_key === user_index
                    ? `translateY(-2px)`
                    : `translateY(0)`};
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
                `}
                key={user.username}
                onClick={(event) => {
                  setActivityListData(() => ({
                    plot_key: user_index,
                  }));
                }}
              >
                {user.username}
              </button>
            ))}
          </div>
          <div>
            <table
              css={css`
                display: block;
                font-size: min(16px, 2.3vw);
                border: solid;
                border-radius: 15px;
                border-width: 2px;
                padding: 2px;
                width: min(90vw, 600px);
                margin: 10px auto;
                overflow: auto;
                & > :is(thead, tbody) tr:nth-of-type(2n) {
                  background-color: rgba(0, 0, 0, 0.08);
                }
                & > thead tr th {
                  padding: 5px;
                }
                & > tbody tr td {
                  padding: 5px;
                }
              `}
            >
              <thead>
                <tr>
                  <th
                    colSpan={activityList[0].allWorkoutDetails[0].length}
                    key={activityList[activityListData.plot_key].username}
                  >
                    {activityList[activityListData.plot_key].username}
                  </th>
                </tr>
                <tr>
                  {activityList[
                    activityListData.plot_key
                  ].allWorkoutDetails[0]?.map((e, index) => (
                    <th key={index} colSpan={1}>
                      {e.display_name ?? "0"}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activityList[activityListData.plot_key].allWorkoutDetails.map(
                  (singleWorkout, index1) => (
                    <tr key={index1}>
                      {singleWorkout.map((e, index2) => (
                        <td key={index2}>{e.value ?? "0"}</td>
                      ))}
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
