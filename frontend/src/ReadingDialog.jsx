import { useEffect, useRef, useState } from "react";
import { ChevronDown, Trash2, X } from "lucide-react";

export default function ReadingDialog({ method, reading, slot, slots, date, today, readings, onSave, onClose }) {
  const dialog = useRef(null);
  const [day, setDay] = useState(date);
  const [slotId, setSlotId] = useState(slot.id);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const deleting = method === "DELETE";
  const editing = method === "PUT";
  const title = deleting ? "Delete reading?" : editing ? "Edit reading" : "Add reading";
  const action = deleting ? "Delete reading" : editing ? "Save changes" : "Save reading";

  useEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    modal.querySelector("input[name='glucose']")?.select();
    return () => modal.close();
  }, []);

  // The original reading doesn't take up an extra slot when editing.
  const others = readings.filter(row => row.reading_date === day && row.id !== reading?.id);
  const taken = others.some(row => row.time_slot === slotId);
  let warning = "";
  if (day > today) warning = "Date cannot be in the future.";
  else if (others.length >= 4) warning = "You can add only 4 readings per day. Choose another date.";
  else if (taken) warning = "You already have a reading for this time slot on this date.";

  async function submit(event) {
    event.preventDefault();
    if (saving) return;

    let fields;
    if (!deleting) {
      if (!day) return setError("Please select a date.");
      if (warning) return;
      const value = event.currentTarget.glucose.value.trim();
      if (!value) return setError("Please enter a glucose value.");
      if (!/^\d+$/.test(value) || Number(value) < 40 || Number(value) > 600) {
        return setError("Value must be a whole number between 40 and 600 mg/dL.");
      }
      fields = { reading_date: day, time_slot: slotId, glucose_value: Number(value) };
    }

    setSaving(true);
    try {
      await onSave(fields);
    } catch (err) {
      setError(err instanceof TypeError ? "Couldn’t reach Sweety. Please try again." : err.message);
      setSaving(false);
    }
  }

  return (
    <dialog className="reading-modal" ref={dialog} aria-labelledby="reading-title"
      onCancel={event => saving ? event.preventDefault() : onClose()}>
      <form onSubmit={submit} onChange={() => setError("")} noValidate>
        <div className="modal-heading">
          <h2 id="reading-title">{title}</h2>
          <button type="button" aria-label="Close" disabled={saving} onClick={onClose}><X size={20} /></button>
        </div>
        {deleting ? (
          <p>Remove the <strong>{reading.glucose_value} mg/dL</strong> reading for {slot.label} on{" "}
            {new Date(date + "T12:00:00").toLocaleDateString("en-GB", { dateStyle: "long" })}? This can’t be undone.</p>
        ) : (
          <fieldset className="reading-fields" disabled={saving}>
            <label>
              Date
              <input type="date" value={day} max={today} required onChange={e => setDay(e.target.value)} />
            </label>
            <label>
              Time slot
              <select value={slotId} onChange={e => setSlotId(e.target.value)}>
                {slots.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.label}{others.some(row => row.time_slot === item.id) ? " · Logged" : ""}
                  </option>
                ))}
              </select>
              <ChevronDown size={18} />
            </label>
            <label>
              Glucose value
              <input name="glucose" inputMode="numeric" placeholder="40–600" defaultValue={reading?.glucose_value}
                required autoComplete="off" />
              <span>mg/dL</span>
            </label>
          </fieldset>
        )}

        {(error || warning) && <p role="alert" className="auth-error">{error || warning}</p>}
        <div className="modal-actions">
          <button className="cta-secondary" type="button" disabled={saving} onClick={onClose}>Cancel</button>
          <button className={deleting ? "cta-primary delete-reading" : "cta-primary"} type="submit" disabled={saving || !!warning}>
            {deleting && <Trash2 size={17} />}
            {saving ? "Please wait…" : action}
          </button>
        </div>
      </form>
    </dialog>
  );
}
