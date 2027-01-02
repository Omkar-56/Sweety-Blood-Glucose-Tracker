import { before, beforeEach, after } from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import pool from "../db/db.js";
import authRoutes from "../routes/auth.js";
import readingRoutes from "../routes/readings.js";
import reportRoutes from "../routes/reports.js";

process.env.JWT_SECRET = "test-only-secret";
const userToken = jwt.sign({ userId: 7 }, process.env.JWT_SECRET, { expiresIn: "1h" });

const app = express();
app.use(express.json());
app.use("/api", authRoutes);
app.use("/api/readings", readingRoutes);
app.use("/api/reports", reportRoutes);

let server;
let url;
before(() => {
  server = app.listen(0);
  url = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

// Requests use user 7 by default. Pass token: null to test a logged-out user.
export async function request(method, path, { body, token = userToken } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(url + path, {
    method,
    headers,
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

// Supply rows or an error for each database query, in order.
const results = [];
export const queryParams = [];

export function mockQuery(result) {
  results.push(result);
}

beforeEach(t => {
  results.length = 0;
  queryParams.length = 0;

  // Record the SQL parameters without connecting to Supabase.
  t.mock.method(pool, "query", async (sql, params) => {
    queryParams.push(params);
    const rows = results.shift();
    if (rows instanceof Error) throw rows;
    if (!rows) throw new Error("Missing mock query result");
    return { rows, rowCount: rows.length };
  });
});
