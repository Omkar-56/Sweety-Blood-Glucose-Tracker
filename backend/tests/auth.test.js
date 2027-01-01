import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import jwt from "jsonwebtoken";
import authRoutes from "../routes/auth.js";

// These tests use a local server and a test secret. No database is needed.
process.env.JWT_SECRET = "test-only-secret";
const app = express();
app.use("/api", authRoutes);
let server;
let url;

before(() => {
  server = app.listen(0);
  url = `http://127.0.0.1:${server.address().port}/api/auth/me`;
});

after(() => server.close());

test("a valid token returns the signed user ID", async () => {
  const token = jwt.sign({ userId: 7 }, process.env.JWT_SECRET, { expiresIn: "1h" });
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { userId: 7 });
});

test("a missing token returns 401", async () => {
  const response = await fetch(url);
  assert.equal(response.status, 401);
});

test("a token signed with another secret returns 401", async () => {
  const token = jwt.sign({ userId: 7 }, "another-secret", { expiresIn: "1h" });
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 401);
});

test("an expired token returns 401", async () => {
  const token = jwt.sign({ userId: 7 }, process.env.JWT_SECRET, { expiresIn: -1 });
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 401);
});
