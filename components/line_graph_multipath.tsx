type Props = {
  index: number;
  d: string;
};

const LineGraphMultiPath = ({ index }: Props) => {
  return (
    <g key={index}>
      <path
        d={line(currMetric)}
        // stroke={stringToColor(labels + usernames[index])}
        stroke={stringToColor(lineLabel[index])}
        strokeWidth="1"
        style={index > 0 ? { strokeDasharray: "5,5" } : null}
        fill="none"
      />
      <g ref={svgLabelsRef} visibility={cursorLabelVisibility}>
        <circle
          cx={cursorLabel.x}
          cy={cursorLabel.y[index]}
          r="5"
          stroke={stringToColor(lineLabel[index])}
          strokeWidth="2"
          fill="none"
        />
        <line
          x1={cursorLabel.x}
          y1={0}
          x2={cursorLabel.x}
          y2={height}
          stroke="black"
        />

        <text
          x={cursorLabel.x}
          y={height + 15}
          textAnchor="middle"
          style={{
            fontSize: 16,
            fill: "black",
          }}
        >
          {Math.round(cursorLabel.xValue * 10) / 10}
        </text>
        <text
          x={cursorLabel.x - labelBox.width / 2 + 5}
          y={
            -margin.top +
            labelBox.singleLineOffset * index +
            labelBox.singleLineOffset / 2
          }
          alignmentBaseline="middle"
          style={{
            fontSize: labelBox.fontSize,
            // fill: stringToColor(lineLabel[index]),
            fill: "white",
          }}
        >
          {lineLabel[index].slice(0, 5) + ": " + cursorLabel.yValue[index]}
        </text>
      </g>
    </g>
  );
};

export default LineGraphMultiPath;
