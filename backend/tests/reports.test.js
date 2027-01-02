import { test, before, after, mock } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import jwt from "jsonwebtoken";
import pool from "../db/db.js";
import reportRoutes from "../routes/reports.js";

process.env.JWT_SECRET = "test-only-secret";
const token = jwt.sign({ userId: 7 }, process.env.JWT_SECRET, { expiresIn: "1h" });
const app = express();
app.use("/api/reports", reportRoutes);
let server;

before(() => {
  server = app.listen(0);
  mock.method(pool, "query", async () => ({ rows: [] }));
});

after(() => {
  mock.restoreAll();
  server.close();
});

function getReport(path, auth = `Bearer ${token}`) {
  return fetch(`http://127.0.0.1:${server.address().port}/api/reports/${path}`, {
    headers: { Authorization: auth },
  });
}

test("reports require login and a valid selected date", async () => {
  assert.equal((await getReport("daily?date=2026-10-15", "")).status, 401);
  for (const path of ["daily", "monthly?date=15-10-2026", "daily?date=2026-02-29"]) {
    assert.equal((await getReport(path)).status, 400);
  }
  assert.equal((await getReport("weekly?date=2026-10-15")).status, 404);
  assert.equal(pool.query.mock.callCount(), 0);
});

test("daily uses the signed user ID, lists slots and rounds the average", async () => {
  const rows = [
    { time_slot: "morning_fasting", glucose_value: 95 },
    { time_slot: "after_breakfast", glucose_value: 121 },
    { time_slot: "after_lunch", glucose_value: 130 },
  ];
  pool.query.mock.mockImplementationOnce(async () => ({ rows }));
  const response = await getReport("daily?date=2026-10-15&user_id=99");
  assert.equal(response.status, 200);
  assert.deepEqual(pool.query.mock.calls.at(-1).arguments[1], [7, "2026-10-15", "2026-10-15"]);
  assert.deepEqual(await response.json(), {
    start_date: "2026-10-15", end_date: "2026-10-15",
    count: 3, highest: 130, lowest: 95, average: 115.3, readings: rows,
  });
});

test("month-to-date ends on the selected day and monthly covers the previous month", async () => {
  for (const [path, start, end] of [
    ["month-to-date?date=2026-10-15", "2026-10-01", "2026-10-15"],
    ["monthly?date=2026-10-15", "2026-09-01", "2026-09-30"],
    ["monthly?date=2026-01-01", "2025-12-01", "2025-12-31"],
    ["monthly?date=2024-03-31", "2024-02-01", "2024-02-29"],
  ]) {
    const response = await getReport(path);
    assert.equal(response.status, 200);
    assert.deepEqual(pool.query.mock.calls.at(-1).arguments[1], [7, start, end]);
    const report = await response.json();
    assert.equal(report.readings, undefined);
    assert.deepEqual(report.trend, []);
  }
});

test("monthly trend groups slots, leaves gaps and includes leap day", async () => {
  pool.query.mock.mockImplementationOnce(async () => ({ rows: [
    { reading_date: "2024-02-01", time_slot: "morning_fasting", glucose_value: 95 },
    { reading_date: "2024-02-01", time_slot: "after_breakfast", glucose_value: 121 },
    { reading_date: "2024-02-01", time_slot: "after_lunch", glucose_value: 130 },
    { reading_date: "2024-02-29", time_slot: "after_dinner", glucose_value: 150 },
  ] }));
  const response = await getReport("monthly?date=2024-03-10");
  const report = await response.json();
  assert.equal(report.trend.length, 29);
  assert.deepEqual(report.trend[0], {
    day: 1, average: 115.3, slots: { morning_fasting: 95, after_breakfast: 121, after_lunch: 130 },
  });
  assert.deepEqual(report.trend[1], { day: 2, average: null, slots: {} });
  assert.deepEqual(report.trend[28], { day: 29, average: 150, slots: { after_dinner: 150 } });
  assert.equal(report.average, 124);
});

test("month-to-date trend stops on the selected day", async () => {
  pool.query.mock.mockImplementationOnce(async () => ({ rows: [
    { reading_date: "2026-01-02", time_slot: "after_lunch", glucose_value: 122 },
  ] }));
  const response = await getReport("month-to-date?date=2026-01-03");
  const report = await response.json();
  assert.deepEqual(report.trend.map(day => day.average), [null, 122, null]);
});

test("an empty day returns no readings and no invented glucose values", async () => {
  const response = await getReport("daily?date=2026-10-15");
  const report = await response.json();
  assert.equal(response.status, 200);
  assert.equal(report.count, 0);
  assert.deepEqual(report.readings, []);
  assert.deepEqual([report.highest, report.lowest, report.average], [null, null, null]);
  assert.match(report.message, /No readings/);
});
