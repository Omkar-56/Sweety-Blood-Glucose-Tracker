import { test, before, after, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import jwt from "jsonwebtoken";
import pool from "../db/db.js";
import readingRoutes from "../routes/readings.js";

process.env.JWT_SECRET = "test-only-secret";
const token = jwt.sign({ userId: 7 }, process.env.JWT_SECRET, { expiresIn: "1h" });
const reading = { reading_date: "2026-01-10", time_slot: "after_lunch", glucose_value: 120 };
const app = express();
app.use(express.json());
app.use("/api/readings", readingRoutes);
let server;
let url;

before(() => {
  server = app.listen(0);
  url = `http://127.0.0.1:${server.address().port}/api/readings`;
});
after(() => server.close());

// Simulate PostgreSQL responses so these tests never write to Supabase.
beforeEach(() => {
  mock.restoreAll();
  mock.method(pool, "query", async () => ({ rows: [{ is_future: false, total: 0 }] }));
});

function addReading(body, auth = `Bearer ${token}`) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: auth },
    body: JSON.stringify(body),
  });
}

test("adding a reading requires login", async () => {
  const response = await addReading(reading, "");
  assert.equal(response.status, 401);
  assert.equal(pool.query.mock.callCount(), 0);
});

test("saves 40 and 600 using the signed user ID, ignoring a supplied user_id", async () => {
  for (const glucose_value of [40, 600]) {
    const input = { ...reading, glucose_value };
    pool.query.mock.mockImplementationOnce(async () => ({ rows: [{ id: 1, ...input }] }), 1);
    const response = await addReading({ ...input, user_id: 99 });
    assert.equal(response.status, 201);
    assert.deepEqual((await response.json()).reading, { id: 1, ...input });
    assert.deepEqual(pool.query.mock.calls[0].arguments[1], [7, input.reading_date]);
    assert.deepEqual(pool.query.mock.calls[1].arguments[1], [7, input.reading_date, input.time_slot, glucose_value]);
    pool.query.mock.resetCalls();
  }
});

test("rejects missing, fractional, non-numeric and out-of-range values", async () => {
  for (const glucose_value of [undefined, null, "", "120", 120.5, 39, 601]) {
    const response = await addReading({ ...reading, glucose_value });
    assert.equal(response.status, 400);
  }
  assert.equal(pool.query.mock.callCount(), 0);
});

test("rejects unknown slots and malformed dates", async () => {
  for (const invalid of [{ time_slot: "snack" }, { reading_date: "10/01/2026" }]) {
    const response = await addReading({ ...reading, ...invalid });
    assert.equal(response.status, 400);
  }
  assert.equal(pool.query.mock.callCount(), 0);
});

test("a future date is rejected before insert", async () => {
  pool.query.mock.mockImplementationOnce(async () => ({ rows: [{ is_future: true, total: 0 }] }));
  const response = await addReading({ ...reading, reading_date: "2999-01-01" });
  assert.equal(response.status, 400);
  assert.equal(pool.query.mock.callCount(), 1);
});

test("a fifth reading returns the daily limit message", async () => {
  pool.query.mock.mockImplementationOnce(async () => ({ rows: [{ is_future: false, total: 4 }] }));
  const response = await addReading(reading);
  assert.equal(response.status, 409);
  assert.match((await response.json()).message, /4 readings/);
  assert.equal(pool.query.mock.callCount(), 1);
});

test("a duplicate slot reports the slot name", async () => {
  pool.query.mock.mockImplementationOnce(async () => {
    throw Object.assign(new Error("Duplicate slot"), { code: "23505" });
  }, 1);
  const response = await addReading(reading);
  assert.equal(response.status, 409);
  assert.match((await response.json()).message, /After lunch/);
});
