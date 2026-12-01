import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";
import { css } from "@emotion/react";
import LineGraph from "./line_graph";
import { indexToColor } from "./util";

const date = (seconds) =>
  new Date(seconds * 1000).toLocaleDateString("en-US", {
    month: "numeric",
    day: "numeric",
    timeZone: "America/New_York",
  });
const disciplines = [
  "cycling",
  "bike_bootcamp",
  "running",
  "strength",
  "yoga",
  "walking",
  "stretching",
  "meditation",
];

function reportSeries(details, metric) {
  return details.flatMap(({ user, workoutDetails }) => {
    const values =
      workoutDetails.metrics?.find((m) => m.display_name === metric)?.values ||
      [];
    const times = workoutDetails.seconds_since_pedaling_start || [];
    const points = values.flatMap((value, i) =>
      Number.isFinite(times[i]) && Number.isFinite(value)
        ? [{ x: times[i] / 60, y: value }]
        : [],
    );
    return points.length ? [{ label: user.username, points }] : [];
  });
}

function WorkoutReport({ request, personal }) {
  const router = useRouter();
  const [result, setResult] = useState(null);
  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/workoutDetailsByID", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: request,
          signal: abort.signal,
        });
        if (response.status === 401) {
          await router.replace("/login");
          return;
        }
        if (!response.ok) throw new Error();
        const details = await response.json();
        if (!abort.signal.aborted) setResult({ details });
      } catch {
        if (!abort.signal.aborted)
          setResult({ error: "Could not load the selected workout details." });
      }
    }
    load();
    return () => abort.abort();
  }, [request, router]);
  if (!result) return <p role="status">Loading workout details…</p>;
  if (result.error) return <p role="alert">{result.error}</p>;
  const { details } = result;
  const labels = (field) => [
    ...new Set(
      details.flatMap((row) =>
        (row.workoutDetails[field] || [])
          .map((metric) => metric.display_name)
          .filter(Boolean),
      ),
    ),
  ];
  const totals = labels("summaries");
  return (
    <>
      {personal && (
        <p>
          {Math.max(0, details.length - 1)}{" "}
          {details.length === 2 ? "friend" : "friends"} took this workout.
        </p>
      )}
      <table
        css={css`
          margin: 20px auto;
          border-collapse: collapse;
          & th,
          & td {
            padding: 4px 8px;
            border: 1px solid #bbb;
          }
        `}
      >
        <thead>
          <tr>
            <th>User</th>
            <th>Date</th>
            {totals.map((name) => (
              <th key={name}>{name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {details.map(({ user, workoutInfo, workoutDetails }, index) => (
            <tr key={index}>
              <th style={{ color: indexToColor(index) }}>{user.username}</th>
              <td>{date(workoutInfo.created_at)}</td>
              {totals.map((name) => (
                <td key={name}>
                  {workoutDetails.summaries?.find(
                    (m) => m.display_name === name,
                  )?.value ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {labels("metrics").map((metric) => {
        const series = reportSeries(details, metric);
        return (
          series.length > 0 && (
            <LineGraph
              key={metric}
              title={metric}
              margin={{ top: 40, right: 50, bottom: 30, left: 50 }}
              totalWidth={800}
              totalHeight={180}
              data={series.map((s) => s.points)}
              lineLabel={series.map((s) => s.label)}
            />
          )
        );
      })}
    </>
  );
}

export default function WorkoutStats({ users, workouts, personal = false }) {
  const sports = [
    ...new Set([
      ...disciplines,
      ...workouts.flat().map((w) => w.fitness_discipline),
    ]),
  ];
  const [discipline, setDiscipline] = useState(sports[0]);
  const [members, setMembers] = useState(personal ? [users[0].id] : ["", ""]);
  const [selected, setSelected] = useState([]);
  const title = personal ? "Individual Stats" : "Comparison";
  const choices = members.map((id) =>
    (workouts[users.findIndex((u) => u.id === id)] || []).filter(
      (w) => w.fitness_discipline === discipline,
    ),
  );
  const active = choices.map(
    (list, slot) => list.find((w) => w.id === selected[slot]) || list[0],
  );
  const request = active.filter(Boolean).map((w) => ({
    userID: w.user_id,
    workoutID: w.id,
    ...(personal && w.ride?.id ? { compareRide: w.ride.id } : {}),
  }));
  const body = JSON.stringify(request);
  return (
    <section
      css={css`
        padding: 20px;
        text-align: center;
        & label {
          margin: 10px auto;
          display: block;
        }
        & select {
          margin: 5px;
          max-width: 100%;
        }
      `}
    >
      <Head>
        <title>{title}</title>
      </Head>
      <h1>{title}</h1>
      <p>
        {personal
          ? "Compare your workouts with friends who took the same class."
          : "Compare two workouts from you or your friends."}
      </p>
      <Link href="/app">Home</Link>
      <label>
        Fitness Discipline{" "}
        <select
          value={discipline}
          onChange={(e) => {
            setDiscipline(e.target.value);
            setSelected([]);
          }}
        >
          {sports.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {members.map((id, slot) => (
        <div key={slot}>
          {!personal && (
            <label>
              User {slot + 1}{" "}
              <select
                value={id}
                onChange={(e) => {
                  setMembers(
                    members.map((previous, i) =>
                      i === slot ? e.target.value : previous,
                    ),
                  );
                  setSelected(active.map((w, i) => (i === slot ? "" : w?.id)));
                }}
              >
                <option value="">Select user</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username}
                  </option>
                ))}
              </select>
            </label>
          )}
          {id && (
            <label>
              {personal ? "Select Workout" : "Workout " + (slot + 1)}{" "}
              <select
                value={active[slot]?.id || ""}
                disabled={!choices[slot].length}
                onChange={(e) =>
                  setSelected(
                    active.map((w, i) => (i === slot ? e.target.value : w?.id)),
                  )
                }
              >
                {!choices[slot].length && (
                  <option value="">No workouts in this discipline</option>
                )}
                {choices[slot].map((w) => (
                  <option key={w.id} value={w.id}>
                    {date(w.created_at)} | {w.ride?.title || w.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      ))}
      {!!request.length && (
        <WorkoutReport key={body} request={body} personal={personal} />
      )}
    </section>
  );
}
