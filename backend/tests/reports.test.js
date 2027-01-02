import { test } from "node:test";
import assert from "node:assert/strict";
import { request, mockQuery, queryParams } from "./helpers.js";

function getReport(path) {
  return request("GET", "/reports/" + path);
}

test("reports require login and a valid selected date", async () => {
  const loggedOut = await request("GET", "/reports/daily?date=2026-10-15", { token: null });
  assert.equal(loggedOut.status, 401);

  for (const path of ["daily", "monthly?date=15-10-2026", "daily?date=2026-02-29"]) {
    const response = await getReport(path);
    assert.equal(response.status, 400);
  }

  const unknown = await getReport("weekly?date=2026-10-15");
  assert.equal(unknown.status, 404);
  assert.equal(queryParams.length, 0);
});

test("daily uses the signed user ID, lists slots and rounds the average", async () => {
  const readings = [
    { time_slot: "morning_fasting", glucose_value: 95 },
    { time_slot: "after_breakfast", glucose_value: 121 },
    { time_slot: "after_lunch", glucose_value: 130 },
  ];
  mockQuery(readings);
  const response = await getReport("daily?date=2026-10-15&user_id=99");

  assert.equal(response.status, 200);
  assert.deepEqual(queryParams[0], [7, "2026-10-15", "2026-10-15"]);
  assert.deepEqual(response.body, {
    start_date: "2026-10-15",
    end_date: "2026-10-15",
    count: 3,
    highest: 130,
    lowest: 95,
    average: 115.3,
    readings,
  });
});

const dateRanges = [
  // Report, selected date, expected start, expected end
  ["month-to-date", "2026-10-15", "2026-10-01", "2026-10-15"],
  ["monthly", "2026-10-15", "2026-09-01", "2026-09-30"],
  ["monthly", "2026-01-01", "2025-12-01", "2025-12-31"],
  ["monthly", "2024-03-31", "2024-02-01", "2024-02-29"],
];

for (const [type, date, start, end] of dateRanges) {
  test(`${type} on ${date} covers ${start} to ${end}`, async () => {
    mockQuery([]);
    const response = await getReport(`${type}?date=${date}`);

    assert.equal(response.status, 200);
    assert.deepEqual(queryParams[0], [7, start, end]);
    assert.equal(response.body.readings, undefined);
    assert.deepEqual(response.body.trend, []);
  });
}

test("monthly trend groups slots, leaves gaps and includes leap day", async () => {
  mockQuery([
    { reading_date: "2024-02-01", time_slot: "morning_fasting", glucose_value: 95 },
    { reading_date: "2024-02-01", time_slot: "after_breakfast", glucose_value: 121 },
    { reading_date: "2024-02-01", time_slot: "after_lunch", glucose_value: 130 },
    { reading_date: "2024-02-29", time_slot: "after_dinner", glucose_value: 150 },
  ]);
  const response = await getReport("monthly?date=2024-03-10");
  const report = response.body;

  assert.equal(report.trend.length, 29);
  assert.deepEqual(report.trend[0], {
    day: 1, average: 115.3, slots: { morning_fasting: 95, after_breakfast: 121, after_lunch: 130 },
  });
  assert.deepEqual(report.trend[1], { day: 2, average: null, slots: {} });
  assert.deepEqual(report.trend[28], { day: 29, average: 150, slots: { after_dinner: 150 } });
  assert.equal(report.average, 124);
});

test("month-to-date trend stops on the selected day", async () => {
  mockQuery([{ reading_date: "2026-01-02", time_slot: "after_lunch", glucose_value: 122 }]);
  const response = await getReport("month-to-date?date=2026-01-03");
  const averages = response.body.trend.map(day => day.average);

  assert.deepEqual(averages, [null, 122, null]);
});

test("an empty day returns no readings and no invented glucose values", async () => {
  mockQuery([]);
  const response = await getReport("daily?date=2026-10-15");
  const report = response.body;

  assert.equal(response.status, 200);
  assert.equal(report.count, 0);
  assert.deepEqual(report.readings, []);
  assert.equal(report.highest, null);
  assert.equal(report.lowest, null);
  assert.equal(report.average, null);
  assert.match(report.message, /No readings/);
});
