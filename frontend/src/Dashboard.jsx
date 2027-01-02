import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Coffee, MoonStar, Pencil, Plus, Soup, Sunrise, Trash2 } from "lucide-react";
import ReadingDialog from "./ReadingDialog";
import "./dashboard.css";

const slots = [
  { id: "morning_fasting", label: "Morning (fasting)", icon: Sunrise },
  { id: "after_breakfast", label: "After breakfast", icon: Coffee },
  { id: "after_lunch", label: "After lunch", icon: Soup },
  { id: "after_dinner", label: "After dinner", icon: MoonStar },
];

// Keep calendar dates in the same YYYY-MM-DD format as the API.
function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${month}-${day}`;
}

async function readingsApi(method, id, body, signal) {
  const response = await fetch(id ? `/api/readings/${id}` : "/api/readings", {
    method,
    signal,
    headers: {
      Authorization: `Bearer ${sessionStorage.getItem("token")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (response.status === 401) {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("name");
    window.location.replace("/login?expired");
    throw new Error("Please log in again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.message || "Couldn’t reach Sweety. Please try again.");
  }
  return data;
}

function Calendar({ date, today, readings, month, setMonth, onSelect }) {
  const year = month.getFullYear();
  const index = month.getMonth();
  const days = new Date(year, index + 1, 0).getDate();
  const recorded = new Set(readings.map(row => row.reading_date));

  return (
    <section className="month-panel" aria-label="Reading calendar">
      <div className="month-heading">
        <h2 aria-live="polite">{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2>
        <button aria-label="Previous month" onClick={() => setMonth(new Date(year, index - 1, 1))}>
          <ChevronLeft size={19} />
        </button>
        <button aria-label="Next month" onClick={() => setMonth(new Date(year, index + 1, 1))}
          disabled={dateKey(new Date(year, index + 1, 1)) > today}>
          <ChevronRight size={19} />
        </button>
      </div>
      <div className="month-grid">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(day => <span key={day}>{day}</span>)}
        {Array.from({ length: days }, (_, i) => {
          const day = new Date(year, index, i + 1);
          const key = dateKey(day);
          return (
            <button key={key} style={i === 0 ? { gridColumnStart: month.getDay() + 1 } : undefined}
              disabled={key > today} aria-pressed={key === date} aria-current={key === today ? "date" : undefined}
              aria-label={day.toDateString() + (recorded.has(key) ? ", has readings" : "")}
              onClick={() => onSelect(key)}>
              {i + 1}
              {recorded.has(key) && <i />}
            </button>
          );
        })}
      </div>
      <div className="calendar-key">
        <span><i /> Has readings</span>
        <button onClick={() => onSelect(today)}>Today</button>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const today = dateKey(new Date());
  const journal = useRef(null);
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(() => new Date(today.slice(0, 7) + "-01T12:00:00"));
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");

  async function loadReadings(signal) {
    setLoading(true);
    setError("");
    try {
      const data = await readingsApi("GET", null, undefined, signal);
      setReadings(data.readings);
    } catch {
      if (!signal?.aborted) setError("We couldn’t load your readings.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    document.title = "My readings | Sweety";
    const controller = new AbortController();
    loadReadings(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const selectedDay = new Date(date + "T12:00:00");
  const daily = readings.filter(row => row.reading_date === date);
  const nextSlot = slots.find(slot => !daily.some(row => row.time_slot === slot.id));

  function selectDate(newDate) {
    setDate(newDate);
    setMonth(new Date(newDate.slice(0, 7) + "-01T12:00:00"));
    if (journal.current.getBoundingClientRect().top < 0) journal.current.scrollIntoView();
  }

  function changeDay(step) {
    const day = new Date(selectedDay);
    day.setDate(day.getDate() + step);
    selectDate(dateKey(day));
  }

  async function saveReading(fields) {
    const { method, reading } = dialog;
    const data = await readingsApi(method, reading?.id, fields);
    const remaining = readings.filter(row => row.id !== reading?.id);
    if (method === "DELETE") {
      setReadings(remaining);
    } else {
      setReadings([...remaining, data.reading]);
      selectDate(data.reading.reading_date);
    }
    setDialog(null);
    setNotice(data.message);
  }

  return (
    <div className="journal" ref={journal}>
      <div className="journal-title">
        <h1>My <em>readings.</em></h1>
        <button className="cta-primary" aria-label="Add reading" disabled={loading || !!error}
          onClick={() => setDialog({ method: "POST", slot: nextSlot || slots[0] })}>
          <Plus size={19} /> <span>Add <span className="add-label">reading</span></span>
        </button>
      </div>

      <div className="journal-layout">
        <section className="day-panel" aria-label="Daily readings">
          <div className="day-heading">
            <div aria-live="polite">
              <div className="day-nav">
                <h2>{date === today ? "Today" : selectedDay.toLocaleDateString("en-US", { weekday: "long" })}</h2>
                <button aria-label="Previous day" onClick={() => changeDay(-1)}><ChevronLeft size={17} /></button>
                <button aria-label="Next day" onClick={() => changeDay(1)} disabled={date === today}><ChevronRight size={17} /></button>
              </div>
              <p>{selectedDay.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>
            </div>
            {!loading && !error && (
              <div className="day-count">
                {daily.length} of 4 logged
                <div>{slots.map((slot, i) => <i key={slot.id} className={i < daily.length ? "filled" : ""} />)}</div>
              </div>
            )}
          </div>

          {loading && <p className="load-readings" role="status">Loading readings…</p>}
          {error && <p className="load-readings" role="alert">{error} <button onClick={() => loadReadings()}>Try again</button></p>}
          {!loading && !error && slots.map(slot => {
            const reading = daily.find(row => row.time_slot === slot.id);
            const Icon = slot.icon;
            return (
              <div className="slot-row" key={slot.id}>
                <span className={`slot-icon ${slot.id}`}><Icon size={25} strokeWidth={1.7} /></span>
                <h3>{slot.label}</h3>
                {reading ? (
                  <>
                    <div className="slot-value"><strong>{reading.glucose_value}</strong> mg/dL</div>
                    <div className="slot-actions">
                      <button aria-label={`Edit ${slot.label}`} title="Edit reading"
                        onClick={() => setDialog({ method: "PUT", slot, reading })}><Pencil size={17} /></button>
                      <button aria-label={`Delete ${slot.label}`} title="Delete reading"
                        onClick={() => setDialog({ method: "DELETE", slot, reading })}><Trash2 size={17} /></button>
                    </div>
                  </>
                ) : (
                  <button className="slot-add" aria-label={`Add ${slot.label}`}
                    onClick={() => setDialog({ method: "POST", slot })}>
                    <Plus size={16} /> Add
                  </button>
                )}
              </div>
            );
          })}
        </section>
        <Calendar date={date} today={today} month={month} setMonth={setMonth} readings={readings} onSelect={selectDate} />
      </div>

      {dialog && <ReadingDialog {...dialog} slots={slots} date={date} today={today}
        readings={readings} onSave={saveReading} onClose={() => setDialog(null)} />}
      {notice && <div role="status" className="saved-notice"><Check size={18} />{notice}</div>}
    </div>
  );
}
