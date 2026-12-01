import { useRef, useState, useSyncExternalStore } from "react";
import * as d3 from "d3";
import { indexToColor } from "./util";
import { css } from "@emotion/react";
import { dateInput } from "../lib/challenge-dates";

const subscribe = () => () => {};
const localDay = () => dateInput(Date.now() / 1000);

export default function Calendar({
  margin,
  totalWidth,
  totalHeight,
  today,
  userOrder,
  data,
}) {
  const svgRef = useRef(null);

  const day = useSyncExternalStore(subscribe, localDay, () => today);
  const currentDate = new Date(day + "T12:00:00");
  const [selectedDate, setViewDate] = useState(null);
  const viewDate = selectedDate ?? currentDate;

  const monday = d3.timeMonday.floor(viewDate);
  const startDate = d3.timeMonday.offset(monday, -4);
  const endDate = d3.timeMonday.offset(monday, 1);

  // Create an array with the dates for the calendar
  const dates = d3.timeDays(startDate, endDate);

  // Configure the dimensions of the calendar
  const cellSize = 60; // Adjust the cell size as needed
  const cellMargin = 2;
  const width = 7 * cellSize + margin.left + margin.right;
  const height = 6 * cellSize + margin.top + margin.bottom;

  const numberOfUsers = data.length;

  // Define the day labels
  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const fillColor = (date, currDate) => {
    const day = date.getDate();
    const month = date.getMonth();
    const year = date.getFullYear();

    const currDay = currDate.getDate();
    const currMonth = currDate.getMonth();
    const currYear = currDate.getFullYear();

    if (year === currYear && month === currMonth && day === currDay) {
      // return "blue"; // Highlight today's date in blue
      return "white";
    } else if (year < currYear || (year === currYear && month < currMonth)) {
      return "lightgray"; // Dates from previous month
    } else if (year > currYear || (year === currYear && month > currMonth)) {
      return "lightgray"; // Dates from next month
    } else {
      return "white"; // Dates from current month
    }
  };

  const boarderColor = (date, currDate) => {
    const day = date.getDate();
    const month = date.getMonth();
    const year = date.getFullYear();

    const currDay = currDate.getDate();
    const currMonth = currDate.getMonth();
    const currYear = currDate.getFullYear();

    if (year === currYear && month === currMonth && day === currDay) {
      // return "blue"; // Highlight today's date in blue
      return "black";
    }
    return "none";
  };

  const activeDayFillColor = (activeMonthsList, userNumber, currDate) => {
    const currDay = currDate.getDate();
    const currMonth = currDate.getMonth();
    const currYear = currDate.getFullYear();

    const activeMonthsListFiltered = activeMonthsList
      .filter((activeMonth) => activeMonth.year === currYear)
      .filter((e) => e.month === currMonth + 1);

    if (activeMonthsListFiltered.length > 0) {
      if (activeMonthsListFiltered[0].active_days.includes(currDay)) {
        return indexToColor(userOrder[userNumber]);
      }
    }
    return "none";
  };

  return (
    <div
      css={css`
        margin: 0 auto;
        width: min(800px, 90%);
      `}
    >
      <div
        css={css`
          & > input {
            appearance: none;
            background-color: transparent;
            border: 2px solid #1a1a1a;
            border-radius: 10px;
            box-sizing: border-box;
            color: #3b3b3b;
            cursor: pointer;
            display: inline-block;
            font-family: Roobert, -apple-system, BlinkMacSystemFont, "Segoe UI",
              Helvetica, Arial, sans-serif, "Apple Color Emoji",
              "Segoe UI Emoji", "Segoe UI Symbol";
            font-size: min(2vw, 16px);
            font-weight: 600;
            line-height: normal;
            margin: 5px;
            min-height: min(6vw, 30px);
            min-width: 0;
            outline: none;
            padding: min(1vw, 10px);
            padding-left: min(3vw, 20px);
            padding-right: min(3vw, 20px);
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
          value="&#60;&#60;"
          onClick={(event) => {
            setViewDate(
              d3.timeWeek.offset(viewDate, -4)
            );
          }}
        ></input>
        <input
          type="button"
          value="&#60;"
          onClick={(event) => {
            setViewDate(d3.timeWeek.offset(viewDate, -1));
          }}
        ></input>
        <input
          type="button"
          value="Today"
          onClick={(event) => {
            setViewDate(null);
          }}
        ></input>
        <input
          type="button"
          value="&#62;"
          onClick={(event) => {
            setViewDate(d3.timeWeek.offset(viewDate, 1));
          }}
        ></input>
        <input
          type="button"
          value="&#62;&#62;"
          onClick={(event) => {
            setViewDate(
              d3.timeWeek.offset(viewDate, 4)
            );
          }}
        ></input>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${width + margin.left + margin.right} ${
          height + margin.top + margin.bottom
        }`}
      >
        <g
          css={css`
            & > * {
              transition: all 500ms cubic-bezier(0.23, 1, 0.32, 1);
            }
          `}
          transform={`translate(${margin.left + margin.right}, ${margin.top})`}
        >
          {
            // day of the week labels
            dayLabels.map((day, dayIndex) => (
              <text
                key={dayIndex}
                x={(dayIndex % 7) * cellSize + cellSize / 2}
                y={-margin.top / 2}
                textAnchor="middle"
                alignmentBaseline="middle"
                style={{
                  fontSize: 16,
                  fill: "black",
                }}
              >
                {day}
              </text>
            ))
          }
          {
            // draw rectangles for the calendar
            dates.map((date, dateIndex) => (
              <rect
                key={dateIndex}
                x={(dateIndex % 7) * cellSize + cellMargin}
                y={Math.floor(dateIndex / 7) * cellSize + cellMargin}
                width={cellSize - cellMargin}
                height={cellSize - cellMargin}
                // rx="5"
                // ry="5"

                style={{
                  fill: fillColor(date, currentDate),
                  fillOpacity: "0.25",
                  strokeWidth: 1,
                  stroke: boarderColor(date, currentDate),
                }}
              ></rect>
            ))
          }
          {
            // date month above numbers
            dates.map((date, dateIndex) => (
              <text
                key={dateIndex}
                x={(dateIndex % 7) * cellSize + cellSize / 2}
                y={Math.floor(dateIndex / 7) * cellSize + cellSize / 4}
                textAnchor="middle"
                alignmentBaseline="middle"
                style={{
                  fontSize: 8,
                  fill: "black",
                }}
              >
                {date.toLocaleDateString(undefined, { month: "short" })}
              </text>
            ))
          }
          {
            // date numbers
            dates.map((date, dateIndex) => (
              <text
                key={dateIndex}
                x={(dateIndex % 7) * cellSize + cellSize / 2}
                y={Math.floor(dateIndex / 7) * cellSize + cellSize / 2}
                textAnchor="middle"
                alignmentBaseline="middle"
                style={{
                  fontSize: 16,
                  fill: "black",
                }}
              >
                {date.getDate().toString()}
              </text>
            ))
          }
          {
            // draw activity rectangles
            dates.map((date, dateIndex) =>
              data.map((activeMonthList, userIndex) => (
                <rect
                  key={dateIndex + "-" + userIndex}
                  x={(dateIndex % 7) * cellSize + cellMargin}
                  y={
                    Math.floor(dateIndex / 7) * cellSize +
                    cellMargin +
                    userIndex * (cellSize / numberOfUsers)
                  }
                  width={cellSize - cellMargin}
                  height={(cellSize - cellMargin) / numberOfUsers}
                  // rx="5"
                  // ry="5"
                  style={{
                    fill: activeDayFillColor(
                      activeMonthList.months,
                      userIndex,
                      date
                    ),
                    fillOpacity: "0.5",
                  }}
                ></rect>
              ))
            )
          }
        </g>
      </svg>
    </div>
  );
}
