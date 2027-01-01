import { useState } from "react";
import lens from "./lens.png?inline";

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const today = new Date().getDay();
const todayIndex = 6;

// Before and after breakfast, starting six days ago and ending today.
const week = [
  [92, 108], [99, 125], [94, 116], [106, 132],
  [96, 124], [110, 140], [104, 128],
].map(([before, after], index) => {
  const name = weekdays[(today - todayIndex + index + 7) % 7];
  const average = (before + after) / 2;
  // Seven equal columns, with the sample chart scaled from 90 to 140 mg/dL.
  return { name, before, after, average, x: index * 10 + 5, y: (140 - average) * 2 };
});

// Connect each pair of daily averages with a smooth curve.
let curve = `M5 ${week[0].y}`;
for (let i = 1; i < week.length; i++) {
  const { x, y } = week[i];
  const middle = x - 5;
  curve += ` C${middle} ${week[i - 1].y} ${middle} ${y} ${x} ${y}`;
}

function WeekChart({ selected, onSelect }) {
  const day = week[selected];

  return (
    <div className="chart-wrap">
      <div className="chart-caption">
        <span>Daily average</span>
        <strong>{day.average} mg/dL</strong>
      </div>
      <div className="chart-plot">
        <div className="chart-grid" aria-hidden="true"><i /><i /><i /></div>
        <svg className="week-chart" viewBox="0 0 70 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--leaf)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="var(--leaf)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={curve + " V100 H5 Z"} fill="url(#chart-fill)" />
          <path className="chart-line" d={curve} />
        </svg>
        <div className="chart-marker" aria-hidden="true"
          style={{ left: `${day.x / 70 * 100}%`, top: `${day.y}%` }}>
          <span key={selected} />
        </div>
      </div>
      <div className="chart-days" role="radiogroup" aria-label="Explore sample readings by day">
        {week.map(({ name, average, before, after }, index) => (
          <label key={name} onPointerEnter={(event) => {
            if (event.pointerType === "mouse") onSelect(index);
          }}>
            <input type="radio" className="sr-only" name="preview-day"
              aria-label={`${name}, average ${average} mg/dL, ${before} before breakfast and ${after} after`}
              checked={selected === index} onChange={() => onSelect(index)} />
            <span>{name.slice(0, 3)}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

// Move the reflection without re-rendering the chart on every mouse movement.
function moveReflection(event) {
  const card = event.currentTarget;
  const { left, top } = card.getBoundingClientRect();
  card.style.setProperty("--light", `${event.clientX - left}px ${event.clientY - top}px`);
}

export default function ReadingPreview() {
  const [selected, setSelected] = useState(todayIndex);
  const day = week[selected];
  const readings = [
    { label: "Before breakfast", time: "8:10 am", value: day.before },
    { label: "After breakfast", time: "10:35 am", value: day.after },
  ];

  return (
    <div className="visual-stage">
      {/* The lens map's red and green channels shift background pixels horizontally
          and vertically, with a stronger bend near the rounded rim. */}
      <svg className="absolute" width="0" height="0" aria-hidden="true">
        <filter id="glass-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={lens} preserveAspectRatio="none" result="edges" />
          <feDisplacementMap in="SourceGraphic" in2="edges" scale="255" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      <section className="preview-card" aria-label="Sample weekly and daily readings"
        onMouseMove={moveReflection}
        onMouseLeave={event => event.currentTarget.style.removeProperty("--light")}>
        <div className="preview-topline">
          <div className="preview-brand">
            <img className="brand-mark" src="/sweety.svg" alt="" />
            <span>Sweety<span className="wordmark-dot">.</span></span>
          </div>
          <span className="sample-tag"><span /> Sample view</span>
        </div>
        <div className="preview-heading-row">
          <div>
            <span className="preview-eyebrow">YOUR WEEK AT A GLANCE</span>
            <h2>A little more in view.</h2>
          </div>
          <div className="week-chip"><span>7</span><small>days</small></div>
        </div>

        <WeekChart selected={selected} onSelect={setSelected} />

        <div className="readings-heading">
          <strong>{selected === todayIndex ? "Today" : day.name}’s readings</strong><span>Up to 4 a day</span>
        </div>
        <div className="reading-list">
          {readings.map(({ label, time, value }) => (
            <div className="reading-row" key={label}>
              <span className="reading-dot" />
              <span className="reading-label">{label}</span>
              <span className="reading-time">{time}</span>
              <strong className="reading-value" key={selected}>{value}</strong>
            </div>
          ))}
        </div>
        <div className="preview-footnote">Sample values shown for illustration</div>
      </section>
    </div>
  );
}
