import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import api from "./api";
import { dateKey, shiftDay, slots } from "./readings";
import ReadingDialog from "./ReadingDialog";
import "./dashboard.css";

function Calendar({ date, today, readings, month, setMonth, onSelect }) {
  const [expanded, setExpanded] = useState(false);
  const panel = useRef(null);
  const label = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const year = month.getFullYear();
  const index = month.getMonth();
  const days = new Date(year, index + 1, 0).getDate();
  const recorded = new Set(readings.map(row => row.reading_date));

  useEffect(() => {
    if (expanded && window.matchMedia("(width < 870px)").matches) {
      panel.current.scrollIntoView({ block: "nearest" });
    }
  }, [expanded]);

  function changeMonth(step) {
    setMonth(new Date(year, index + step, 1));
    setExpanded(true);
  }

  function chooseDay(day) {
    setExpanded(false);
    onSelect(day);
  }

  return (
    <section ref={panel} className={`month-panel${expanded ? " expanded" : ""}`} aria-label="Reading calendar">
      <div className="month-heading">
        <h2 aria-live="polite">{label}</h2>
        <button className="calendar-toggle" aria-label={expanded ? "Hide calendar" : "Show calendar"}
          aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <ChevronDown size={17} />
        </button>
        <button aria-label="Previous month" onClick={() => changeMonth(-1)}>
          <ChevronLeft size={19} />
        </button>
        <button aria-label="Next month" onClick={() => changeMonth(1)}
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
              onClick={() => chooseDay(key)}>
              {i + 1}
              {recorded.has(key) && <i />}
            </button>
          );
        })}
      </div>
      <div className="calendar-key">
        <span><i /> Has readings</span>
        <button onClick={() => chooseDay(today)}>Today</button>
      </div>
    </section>
  );
}

export default function Dashboard({ date, today, onDateChange }) {
  const journal = useRef(null);
  const [month, setMonth] = useState(() => new Date(date.slice(0, 7) + "-01T12:00:00"));
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");

  async function loadReadings(signal) {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/readings", { signal });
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
    onDateChange(newDate);
    setMonth(new Date(newDate.slice(0, 7) + "-01T12:00:00"));
    if (journal.current.getBoundingClientRect().top < 0) journal.current.scrollIntoView();
  }

  async function saveReading(fields) {
    const { method, reading } = dialog;
    const url = reading ? `/readings/${reading.id}` : "/readings";
    const { data } = await api({ method, url, data: fields });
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
                <button aria-label="Previous day" onClick={() => selectDate(shiftDay(date, -1))} disabled={date === "0001-01-01"}><ChevronLeft size={17} /></button>
                <button aria-label="Next day" onClick={() => selectDate(shiftDay(date, 1))} disabled={date === today}><ChevronRight size={17} /></button>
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
