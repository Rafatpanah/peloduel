import { useRef } from "react";
import * as d3 from "d3";
import { indexToColor } from "./util";
import { css } from "@emotion/react";

export default function Calendar({ margin, totalWidth, totalHeight, data }) {
  const svgRef = useRef(null);

  // Get the current date
  const currentDate = new Date();
  // const currentDate = new Date(
  //   new Date().getTime() + 25 * 24 * 60 * 60 * 1000
  // );

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();
  const currentDay = currentDate.getDate();

  // Calculate the Monday of the current week
  const currentWeekday = currentDate.getDay();
  const mondayOfCurrentWeek = new Date(
    currentYear,
    currentMonth,
    currentDay + (1 - currentWeekday)
  );

  // Calculate the starting date 5 weeks prior to the Monday of the current week
  const startDate =
    currentWeekday === 0
      ? new Date(mondayOfCurrentWeek.getTime() - 5 * 7 * 24 * 60 * 60 * 1000)
      : new Date(mondayOfCurrentWeek.getTime() - 4 * 7 * 24 * 60 * 60 * 1000);

  // const startDate = new Date(
  //   currentYear,
  //   currentMonth,
  //   mondayOfCurrentWeek.getDate() - 35
  // );

  // Calculate the ending date 6 days from the current date
  const dateOffset = currentWeekday === 0 ? 1 : 8 + (0 - currentWeekday);
  const endDate = new Date(currentYear, currentMonth, currentDay + dateOffset);

  // Create an array with the dates for the calendar
  const dates = d3.timeDays(startDate, endDate);

  // Configure the dimensions of the calendar
  const cellSize = 60; // Adjust the cell size as needed
  const cellMargin = 1;
  const width = 7 * cellSize + margin.left + margin.right;
  const height = 6 * cellSize + margin.top + margin.bottom;

  const numberOfUsers = data.length;

  // Define the day labels
  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const fillColor = (date, currentDate) => {
    const day = date.getDate();
    const month = date.getMonth();
    const year = date.getFullYear();

    const currentDay = currentDate.getDate();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();

    if (month === currentMonth && day === currentDay) {
      return "blue"; // Highlight today's date in blue
    } else if (
      year < currentYear ||
      (year === currentYear && month < currentMonth)
    ) {
      return "lightgray"; // Dates from previous month
    } else if (
      year > currentYear ||
      (year === currentYear && month > currentMonth)
    ) {
      return "lightgray"; // Dates from next month
    } else {
      return "white"; // Dates from current month
    }
  };

  const activeDayFillColor = (activeMonthsList, userNumber, currentDate) => {
    const currentDay = currentDate.getDate();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();

    const test = activeMonthsList
      .filter((activeMonth) => activeMonth.year === currentYear)
      .filter((e) => e.month === currentMonth + 1);

    if (test.length > 0) {
      if (test[0].active_days.includes(currentDay)) {
        return indexToColor(userNumber);
      }
    }
    return "none";
  };

  return (
    <div
      css={css`
        margin: 0 auto;
        width: min(1000px, 90%);
      `}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width + margin.left + margin.right} ${
          height + margin.top + margin.bottom
        }`}
      >
        <g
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
            // draw rectangles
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
                }}
              ></rect>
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
                    userIndex * (cellSize / numberOfUsers)
                  }
                  width={cellSize - cellMargin}
                  height={cellSize / numberOfUsers}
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
