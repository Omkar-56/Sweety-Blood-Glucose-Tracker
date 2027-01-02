import { test } from "node:test";
import assert from "node:assert/strict";
import { request, mockQuery, queryParams } from "./helpers.js";

const reading = { reading_date: "2026-01-10", time_slot: "after_lunch", glucose_value: 120 };
const emptyDay = { is_future: false, total: 0 };

function addReading(body) {
  return request("POST", "/readings", { body });
}

test("all readings routes require login", async () => {
  for (const method of ["GET", "POST", "PUT", "DELETE"]) {
    const path = method === "PUT" || method === "DELETE" ? "/readings/1" : "/readings";
    const response = await request(method, path, { token: null });
    assert.equal(response.status, 401);
  }
  assert.equal(queryParams.length, 0);
});

for (const value of [40, 600]) {
  test(`saves ${value} using the signed user ID, ignoring a supplied user_id`, async () => {
    const input = { ...reading, glucose_value: value };
    const saved = { id: 1, ...input };

    // The route checks the daily limit before saving the reading.
    mockQuery([emptyDay]);
    mockQuery([saved]);
    const response = await addReading({ ...input, user_id: 99 });

    assert.equal(response.status, 201);
    assert.deepEqual(response.body.reading, saved);
    assert.deepEqual(queryParams[0], [7, input.reading_date, null]);
    assert.deepEqual(queryParams[1], [7, input.reading_date, input.time_slot, value]);
  });
}

test("rejects missing, fractional, non-numeric and out-of-range values", async () => {
  for (const value of [undefined, null, "", "120", 120.5, 39, 601]) {
    const response = await addReading({ ...reading, glucose_value: value });
    assert.equal(response.status, 400);
  }
  assert.equal(queryParams.length, 0);
});

test("rejects unknown slots and malformed dates", async () => {
  const badSlot = await addReading({ ...reading, time_slot: "snack" });
  const badDate = await addReading({ ...reading, reading_date: "10/01/2026" });

  assert.equal(badSlot.status, 400);
  assert.equal(badDate.status, 400);
  assert.equal(queryParams.length, 0);
});

test("a future date is rejected before insert", async () => {
  mockQuery([{ is_future: true, total: 0 }]);
  const response = await addReading({ ...reading, reading_date: "2999-01-01" });

  assert.equal(response.status, 400);
  assert.equal(queryParams.length, 1);
});

test("a fifth reading returns the daily limit message", async () => {
  mockQuery([{ is_future: false, total: 4 }]);
  const response = await addReading(reading);

  assert.equal(response.status, 409);
  assert.match(response.body.message, /4 readings/);
  assert.equal(queryParams.length, 1);
});

test("a duplicate slot reports the slot name", async () => {
  const error = new Error("Duplicate slot");
  error.code = "23505";
  mockQuery([emptyDay]);
  mockQuery(error);

  const response = await addReading(reading);
  assert.equal(response.status, 409);
  assert.match(response.body.message, /After lunch/);
});

test("lists the signed-in user's readings with an optional date filter", async () => {
  mockQuery([reading]);
  const all = await request("GET", "/readings?user_id=99");
  assert.deepEqual(all.body, { readings: [reading] });
  assert.deepEqual(queryParams[0], [7, null]);

  mockQuery([reading]);
  const filtered = await request("GET", "/readings?date=2026-01-10");
  assert.equal(filtered.status, 200);
  assert.deepEqual(queryParams[1], [7, "2026-01-10"]);

  const invalid = await request("GET", "/readings?date=abc");
  assert.equal(invalid.status, 400);
});

test("reading IDs and edit values are validated before querying", async () => {
  for (const id of ["0", "-1", "abc", "2147483648"]) {
    const response = await request("GET", "/readings/" + id);
    assert.equal(response.status, 400);
  }
  const body = { ...reading, glucose_value: 601 };
  const response = await request("PUT", "/readings/3", { body });
  assert.equal(response.status, 400);
  assert.equal(queryParams.length, 0);
});

test("editing excludes the current reading from the limit and uses the signed user ID", async () => {
  const updated = { id: 3, ...reading };
  mockQuery([{ is_future: false, total: 3 }]);
  mockQuery([updated]);

  const body = { ...reading, user_id: 99 };
  const response = await request("PUT", "/readings/3", { body });

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.reading, updated);
  assert.deepEqual(queryParams[0], [7, reading.reading_date, "3"]);
  assert.deepEqual(queryParams[1], [reading.reading_date, reading.time_slot, 120, 7, "3"]);
});

test("get, edit and delete return 404 when no reading belongs to this user", async () => {
  mockQuery([]);
  const get = await request("GET", "/readings/5");
  assert.equal(get.status, 404);

  mockQuery([emptyDay]);
  mockQuery([]);
  const edit = await request("PUT", "/readings/5", { body: reading });
  assert.equal(edit.status, 404);

  mockQuery([]);
  const remove = await request("DELETE", "/readings/5");
  assert.equal(remove.status, 404);
});

test("get and delete use both the signed user ID and reading ID", async () => {
  const saved = { id: 3, ...reading };
  mockQuery([saved]);
  const get = await request("GET", "/readings/3");
  assert.deepEqual(get.body.reading, saved);
  assert.deepEqual(queryParams[0], [7, "3"]);

  mockQuery([saved]);
  const remove = await request("DELETE", "/readings/3");
  assert.equal(remove.status, 200);
  assert.deepEqual(queryParams[1], [7, "3"]);
});
