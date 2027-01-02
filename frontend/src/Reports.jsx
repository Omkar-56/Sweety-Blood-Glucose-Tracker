import { useEffect, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import api from "./api";
import { shiftDay, slots } from "./readings";
import "./reports.css";

function formatDay(date, year = true) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: year ? "numeric" : undefined,
  });
}

function Summary({ report }) {
  return (
    <dl className="report-stats">
      <div>
        <dt><Activity size={17} /> Average</dt>
        <dd>{report.average.toFixed(1)} <span>mg/dL</span></dd>
      </div>
      <div>
        <dt><ArrowDownRight size={17} /> Lowest</dt>
        <dd>{report.lowest} <span>mg/dL</span></dd>
      </div>
      <div>
        <dt><ArrowUpRight size={17} /> Highest</dt>
        <dd>{report.highest} <span>mg/dL</span></dd>
      </div>
    </dl>
  );
}

function Report({ type, title, date }) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const daily = type === "daily";

  async function loadReport(signal) {
    setError("");
    try {
      const { data } = await api.get(`/reports/${type}`, { params: { date }, signal });
      setReport(data);
    } catch (err) {
      if (!signal?.aborted) setError(err.response?.data?.message || "Couldn’t load this report.");
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    loadReport(controller.signal);
    return () => controller.abort();
  }, [date, type]);

  return (
    <section className={`report-panel ${type}`} aria-label={title}>
      <div className="report-heading">
        <h2>{title}</h2>
        {report && <span>{report.count} {report.count === 1 ? "reading" : "readings"}</span>}
      </div>
      {report && (
        <p className="report-period">
          {type === "monthly" && "Previous month · "}
          {report.start_date !== report.end_date && `${formatDay(report.start_date, false)} – `}
          {formatDay(report.end_date)}
        </p>
      )}

      {error && <p role="alert" className="report-message">{error} <button onClick={() => loadReport()}>Try again</button></p>}
      {!report && !error && <p className="report-message" role="status">Loading report…</p>}
      {report?.count === 0 && (
        <div className="report-message">
          <p>{daily ? "No readings for this day yet." : "No readings recorded for this period."}</p>
          {daily && <a href={`/dashboard?date=${date}`} className="cta-secondary"><Plus size={17} /> Log a reading</a>}
        </div>
      )}
      {report?.count > 0 && <Summary report={report} />}
      {daily && report?.count > 0 && (
        <ul>
          {report.readings.map(reading => {
            const slot = slots.find(item => item.id === reading.time_slot);
            const Icon = slot.icon;
            return (
              <li key={reading.id}>
                <span className={`slot-icon ${slot.id}`}><Icon size={21} strokeWidth={1.7} /></span>
                {slot.label}
                <span className="slot-value"><strong>{reading.glucose_value}</strong> mg/dL</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function Reports({ date, today, onDateChange }) {
  useEffect(() => {
    document.title = "My reports | Sweety";
  }, []);

  return (
    <div className="journal reports">
      <div className="journal-title">
        <h1>My <em>reports.</em></h1>
        <div className="day-nav report-picker">
          <button aria-label="Previous day" onClick={() => onDateChange(shiftDay(date, -1))} disabled={date === "0001-01-01"}>
            <ChevronLeft size={18} />
          </button>
          <input aria-label="Report date" type="date" min="0001-01-01" max={today} value={date}
            onChange={event => {
              const input = event.target;
              if (input.value && input.validity.valid) onDateChange(input.value);
            }} />
          <button aria-label="Next day" onClick={() => onDateChange(shiftDay(date, 1))} disabled={date === today}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Reset all three reports when the selected date changes. */}
      <div className="report-layout" key={date}>
        <Report type="daily" title="Daily" date={date} />
        <Report type="month-to-date" title="Month-to-date" date={date} />
        <Report type="monthly" title="Monthly" date={date} />
      </div>
    </div>
  );
}
