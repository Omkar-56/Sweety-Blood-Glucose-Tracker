import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { request } from "./helpers.js";

test("a valid token returns the signed user ID", async () => {
  const response = await request("GET", "/auth/me");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { userId: 7 });
});

test("a missing token returns 401", async () => {
  const response = await request("GET", "/auth/me", { token: null });
  assert.equal(response.status, 401);
});

test("a token signed with another secret returns 401", async () => {
  const token = jwt.sign({ userId: 7 }, "another-secret", { expiresIn: "1h" });
  const response = await request("GET", "/auth/me", { token });
  assert.equal(response.status, 401);
});

test("an expired token returns 401", async () => {
  const token = jwt.sign({ userId: 7 }, process.env.JWT_SECRET, { expiresIn: -1 });
  const response = await request("GET", "/auth/me", { token });
  assert.equal(response.status, 401);
});
