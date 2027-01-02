import bcrypt from "bcrypt";
import pool from "./db.js";

const email = "demo@sweety.test";
const password = "SweetyDemo42!";

try {
  const hash = await bcrypt.hash(password, 10);

  // Only a newly created demo user receives sample readings.
  const result = await pool.query(
    `WITH demo AS (
       INSERT INTO users (name, email, password_hash)
       VALUES ('Jamie Patel', $1, $2)
       ON CONFLICT (email) DO NOTHING
       RETURNING id
     )
     INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
     SELECT demo.id, CURRENT_DATE - days_ago, slot, base_value + floor(random() * 25)
     FROM demo
     CROSS JOIN generate_series(0, 60) AS days_ago
     CROSS JOIN (VALUES
       ('morning_fasting', 85),
       ('after_breakfast', 110),
       ('after_lunch', 120),
       ('after_dinner', 105)
     ) AS slots(slot, base_value)
     -- Leave two slots open today so you can try adding readings.
     WHERE days_ago > 0 OR slot IN ('morning_fasting', 'after_breakfast')`,
    [email, hash]
  );

  if (result.rowCount) {
    console.log(`Created ${email} with ${result.rowCount} sample readings.`);
  } else {
    console.log(`${email} already exists. No changes made.`);
  }
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
