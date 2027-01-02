import { Coffee, MoonStar, Soup, Sunrise } from "lucide-react";

export const slots = [
  { id: "morning_fasting", label: "Morning (fasting)", icon: Sunrise },
  { id: "after_breakfast", label: "After breakfast", icon: Coffee },
  { id: "after_lunch", label: "After lunch", icon: Soup },
  { id: "after_dinner", label: "After dinner", icon: MoonStar },
];

// Use local calendar dates in the API's YYYY-MM-DD format.
export function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${month}-${day}`;
}

export function shiftDay(date, step) {
  const day = new Date(date + "T12:00:00");
  day.setDate(day.getDate() + step);
  return dateKey(day);
}
