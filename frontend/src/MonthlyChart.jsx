import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { slots } from "./readings";

function DayDetails({ active, payload, month }) {
  const point = payload?.[0]?.payload;
  if (!active || point?.average == null) return null;

  return (
    <div className="trend-tooltip">
      <strong>{point.day} {month}</strong>
      <p>Average <b>{point.average.toFixed(1)} mg/dL</b></p>
      {slots.map(slot => point.slots[slot.id] != null && (
        <p key={slot.id}>{slot.label} <span>{point.slots[slot.id]}</span></p>
      ))}
    </div>
  );
}

export default function MonthlyChart({ monthly, monthToDate }) {
  const [previous, setPrevious] = useState(true);
  const { report, error, retry } = previous ? monthly : monthToDate;
  const days = report?.trend || [];
  const recorded = days.filter(day => day.average !== null);
  const hasGaps = recorded.length > 1 && recorded.at(-1).day - recorded[0].day + 1 > recorded.length;
  const month = report && new Date(report.end_date + "T12:00:00")
    .toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <section className="report-panel trend-panel" aria-label="Monthly trend">
      <div className="report-heading">
        <div>
          <h2>Monthly trend</h2>
          {report && <p className="report-period">{month} · Daily average in mg/dL</p>}
        </div>
        <div className="trend-switch" role="group" aria-label="Chart period">
          <button aria-pressed={previous} onClick={() => setPrevious(true)}>Previous month</button>
          <button aria-pressed={!previous} onClick={() => setPrevious(false)}>Month-to-date</button>
        </div>
      </div>

      {error && <p className="report-message" role="alert">{error} <button onClick={retry}>Try again</button></p>}
      {!report && !error && <p className="report-message" role="status">Loading chart…</p>}
      {report?.count === 0 && <p className="report-message">No readings to plot for this period.</p>}
      {recorded.length > 0 && (
        <div className="trend-plot">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={days} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}
              title={`Daily average glucose in mg/dL for ${month}`}>
              <CartesianGrid vertical={false} syncWithTicks stroke="var(--line)" strokeDasharray="4 5" />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tickMargin={10}
                interval="preserveStartEnd" minTickGap={18} padding={{ left: 6, right: 6 }} />
              <YAxis width={40} axisLine={false} tickLine={false} tickMargin={10}
                allowDecimals={false} domain={[min => Math.floor(min / 20) * 20 - 10, max => Math.ceil(max / 20) * 20 + 10]} />
              <Tooltip content={<DayDetails month={month} />} cursor={{ stroke: "#a3bbaa", strokeDasharray: "4 4" }} />
              {/* Only the dashed line crosses days without readings. */}
              {hasGaps && <Line dataKey="average" connectNulls dot={false} activeDot={false} tooltipType="none"
                stroke="#77a88a" strokeDasharray="4 5" isAnimationActive={false} />}
              <Line dataKey="average" stroke="var(--leaf)" strokeWidth={2.5} isAnimationActive={false}
                dot={{ r: 3, fill: "white", strokeWidth: 2 }} activeDot={{ r: 5, fill: "var(--primary)" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {hasGaps && <p className="trend-note">Dashes mark days without readings.</p>}
    </section>
  );
}
