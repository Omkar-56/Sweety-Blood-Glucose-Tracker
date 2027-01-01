import express from "express";
import pool from "../db/db.js";
import verifyToken from "../middleware/verifyToken.js";

const router = express.Router();

const slots = {
  morning_fasting: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};

router.use(verifyToken);

function validDateFormat(date) {
  return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date);
}

router.param("id", (req, res, next, id) => {
  // Reading IDs are positive PostgreSQL integers.
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
    return res.status(400).json({ message: "Invalid reading ID." });
  }
  next();
});

// No date means all readings, newest day first.
router.get("/", async (req, res) => {
  const { date } = req.query;
  if (date !== undefined && !validDateFormat(date)) {
    return res.status(400).json({ message: "Enter a valid date in YYYY-MM-DD format." });
  }

  const result = await pool.query(
    `SELECT id, reading_date::text, time_slot, glucose_value::int
     FROM readings
     WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2)
     ORDER BY reading_date DESC,
       CASE time_slot
         WHEN 'morning_fasting' THEN 1
         WHEN 'after_breakfast' THEN 2
         WHEN 'after_lunch' THEN 3
         WHEN 'after_dinner' THEN 4
       END`,
    [req.userId, date ?? null]
  );
  res.json({ readings: result.rows });
});

router.get("/:id", async (req, res) => {
  const result = await pool.query(
    `SELECT id, reading_date::text, time_slot, glucose_value::int
     FROM readings WHERE user_id = $1 AND id = $2`,
    [req.userId, req.params.id]
  );

  if (!result.rows.length) {
    return res.status(404).json({ message: "Reading not found." });
  }
  res.json({ reading: result.rows[0] });
});

// Adding and editing use the same validation rules.
router.post("/", validateReading, async (req, res) => {
  const { reading_date, time_slot, glucose_value } = req.body;
  const result = await pool.query(
    `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
     VALUES ($1, $2, $3, $4)
     RETURNING id, reading_date::text, time_slot, glucose_value::int`,
    [req.userId, reading_date, time_slot, glucose_value]
  );
  res.status(201).json({ message: "Reading added successfully.", reading: result.rows[0] });
});

router.put("/:id", validateReading, async (req, res) => {
  const { reading_date, time_slot, glucose_value } = req.body;
  const result = await pool.query(
    `UPDATE readings SET reading_date = $1, time_slot = $2, glucose_value = $3
     WHERE user_id = $4 AND id = $5
     RETURNING id, reading_date::text, time_slot, glucose_value::int`,
    [reading_date, time_slot, glucose_value, req.userId, req.params.id]
  );

  if (!result.rows.length) {
    return res.status(404).json({ message: "Reading not found." });
  }
  res.json({ message: "Reading updated successfully.", reading: result.rows[0] });
});

router.delete("/:id", async (req, res) => {
  const result = await pool.query(
    "DELETE FROM readings WHERE user_id = $1 AND id = $2",
    [req.userId, req.params.id]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Reading not found." });
  }
  res.json({ message: "Reading deleted successfully." });
});

async function validateReading(req, res, next) {
  const { reading_date, time_slot, glucose_value } = req.body || {};

  if (glucose_value == null || glucose_value === "") {
    return res.status(400).json({ message: "Please enter a glucose value." });
  }

  if (!Number.isInteger(glucose_value) || glucose_value < 40 || glucose_value > 600) {
    return res.status(400).json({
      message: "Value must be a whole number between 40 and 600 mg/dL.",
    });
  }

  if (typeof time_slot !== "string" || !Object.hasOwn(slots, time_slot)) {
    return res.status(400).json({ message: "Please select a valid time slot." });
  }

  if (!validDateFormat(reading_date)) {
    return res.status(400).json({ message: "Enter a valid date in YYYY-MM-DD format." });
  }

  // Exclude the reading being edited so a full day can still be corrected.
  const day = await pool.query(
    `SELECT $2::date > CURRENT_DATE AS is_future, COUNT(*)::int AS total
     FROM readings WHERE user_id = $1 AND reading_date = $2
       AND ($3::int IS NULL OR id <> $3)`,
    [req.userId, reading_date, req.params.id ?? null]
  );

  if (day.rows[0].is_future) {
    return res.status(400).json({ message: "Date cannot be in the future." });
  }
  if (day.rows[0].total >= 4) {
    return res.status(409).json({ message: "You can add only 4 readings per day." });
  }
  next();
}

// Express 5 forwards errors from the async routes here.
router.use((error, req, res, next) => {
  // PostgreSQL rejects impossible dates such as February 30.
  if (error.code === "22008" || error.code === "22007") {
    return res.status(400).json({ message: "Please enter a valid calendar date." });
  }

  if (error.code === "23505") {
    return res.status(409).json({
      message: `You already have a reading for ${slots[req.body.time_slot]} on this date.`,
    });
  }
  console.error(error.message);
  res.status(500).json({ message: "Internal server error" });
});

export default router;
