import express from "express";
import pool from "../db/db.js";
import verifyToken from "../middleware/verifyToken.js";

const router = express.Router();

function validDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

  // Compare the parsed day too, since JavaScript rolls February 30 into March.
  const parsed = new Date(date);
  return !isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function getDateRange(type, date) {
  if (type === "daily") {
    return { start: date, end: date };
  }

  const monthStart = date.slice(0, 7) + "-01";
  if (type === "month-to-date") {
    return { start: monthStart, end: date };
  }

  if (type === "monthly") {
    // Day zero of this month is the last day of the previous month.
    const lastDay = new Date(monthStart);
    lastDay.setUTCDate(0);
    const end = lastDay.toISOString().slice(0, 10);
    return { start: end.slice(0, 7) + "-01", end };
  }
}

function average(values) {
  if (!values.length) return null;
  const sum = values.reduce((total, value) => total + value, 0);
  return Math.round(sum * 10 / values.length) / 10;
}

function monthlyTrend(rows, endDate) {
  // Both monthly periods start on day 1. Keep unlogged days in the chart as gaps.
  const dayCount = Number(endDate.slice(-2));
  const days = Array.from({ length: dayCount }, (_, i) => ({ day: i + 1, slots: {} }));

  for (const row of rows) {
    const day = Number(row.reading_date.slice(-2));
    days[day - 1].slots[row.time_slot] = row.glucose_value;
  }
  return days.map(day => ({ ...day, average: average(Object.values(day.slots)) }));
}

router.get("/:type", verifyToken, async (req, res) => {
  const { type } = req.params;
  const { date } = req.query;

  if (!validDate(date) || date.startsWith("0000")) {
    return res.status(400).json({ message: "Enter a valid date in YYYY-MM-DD format." });
  }

  const range = getDateRange(type, date);
  if (!range) {
    return res.status(404).json({ message: "Report type not found." });
  }
  if (range.start.startsWith("0000")) {
    return res.status(400).json({ message: "Select a later month." });
  }

  try {
    const result = await pool.query(
      `SELECT id, reading_date::text, time_slot, glucose_value::int
       FROM readings
       WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
       ORDER BY reading_date, CASE time_slot
         WHEN 'morning_fasting' THEN 1
         WHEN 'after_breakfast' THEN 2
         WHEN 'after_lunch' THEN 3
         WHEN 'after_dinner' THEN 4
       END`,
      [req.userId, range.start, range.end]
    );

    const values = result.rows.map(row => row.glucose_value);
    const count = values.length;

    const report = {
      start_date: range.start,
      end_date: range.end,
      count,
      highest: count ? Math.max(...values) : null,
      lowest: count ? Math.min(...values) : null,
      average: average(values),
    };

    if (type === "daily") report.readings = result.rows;
    else report.trend = count ? monthlyTrend(result.rows, range.end) : [];
    if (!count) report.message = "No readings recorded for this period.";

    res.json(report);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
