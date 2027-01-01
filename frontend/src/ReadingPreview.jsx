import { Check, Sparkles } from "lucide-react";

const sampleReadings = [
  { label: "Before breakfast", time: "8:10 am", value: 104 },
  { label: "After breakfast", time: "10:35 am", value: 128 },
];

function WeekChart() {
  // The same curve draws the trend line and the shaded area below it.
  const curve = "M0 92C27 82 37 92 64 79S102 88 126 71 163 75 188 63s41 13 66 1 43-21 65-10 38 3 58-10 41 13 63-4";

  return (
    <div className="chart-wrap">
      <div className="chart-caption"><span>Daily reading trend</span><span>Past week</span></div>
      <div className="chart-grid" aria-hidden="true"><i /><i /><i /></div>
      <svg className="week-chart" viewBox="0 0 440 150" preserveAspectRatio="none"
        role="img" aria-label="An illustrative seven-day glucose trend chart">
        <defs>
          <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--leaf)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--leaf)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={curve + "v110H0Z"} fill="url(#chart-fill)" />
        <path className="chart-line" d={curve} />
        <circle className="chart-point" cx="440" cy="50" r="5" />
      </svg>
      <div className="chart-days" aria-hidden="true">
        {Array.from("MTWTFSS", (day, index) => <span key={index}>{day}</span>)}
      </div>
    </div>
  );
}

export default function ReadingPreview() {
  return (
    <div className="visual-stage">
      <div className="visual-orbit visual-orbit--one" aria-hidden="true" />
      <div className="visual-orbit visual-orbit--two" aria-hidden="true" />

      <div className="floating-note floating-note--top">
        <span className="note-icon"><Sparkles size={16} /></span>
        <span><strong>One day at a time</strong><small>Little steps count, too</small></span>
      </div>

      <section className="preview-card" aria-label="Sample weekly and daily readings">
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

        <WeekChart />

        <div className="readings-heading">
          <strong>Today’s readings</strong><span>Up to 4 a day</span>
        </div>
        <div className="reading-list">
          {sampleReadings.map(({ label, time, value }) => (
            <div className="reading-row" key={label}>
              <span className="reading-dot" />
              <span className="reading-label">{label}</span>
              <span className="reading-time">{time}</span>
              <strong className="reading-value">{value}</strong>
            </div>
          ))}
        </div>
        <div className="preview-footnote">Sample values shown for illustration</div>
      </section>

      <div className="floating-note floating-note--bottom">
        <span className="note-check"><Check size={15} strokeWidth={2.6} /></span>
        <span><strong>Your progress, over time</strong><small>Daily and monthly views</small></span>
      </div>
    </div>
  );
}
