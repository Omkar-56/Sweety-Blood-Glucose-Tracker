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

router.post("/", verifyToken, async (req, res) => {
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

  if (typeof reading_date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(reading_date)) {
    return res.status(400).json({ message: "Please enter a date in YYYY-MM-DD format." });
  }

  try {
    // Use the same calendar day as the database constraint.
    const day = await pool.query(
      `SELECT $2::date > CURRENT_DATE AS is_future, COUNT(*)::int AS total
       FROM readings WHERE user_id = $1 AND reading_date = $2`,
      [req.userId, reading_date]
    );

    if (day.rows[0].is_future) {
      return res.status(400).json({ message: "Date cannot be in the future." });
    }

    if (day.rows[0].total >= 4) {
      return res.status(409).json({ message: "You can add only 4 readings per day." });
    }

    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date::text, time_slot, glucose_value::int`,
      [req.userId, reading_date, time_slot, glucose_value]
    );

    return res.status(201).json({
      message: "Reading added successfully.",
      reading: result.rows[0],
    });
  } catch (error) {
    // PostgreSQL rejects impossible dates such as February 30.
    if (error.code === "22008" || error.code === "22007") {
      return res.status(400).json({ message: "Please enter a valid calendar date." });
    }

    if (error.code === "23505") {
      return res.status(409).json({
        message: `You already have a reading for ${slots[time_slot]} on this date.`,
      });
    }

    console.error(error.message);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
