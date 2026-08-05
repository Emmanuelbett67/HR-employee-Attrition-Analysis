import * as d3 from "d3";

const grouped = d3.format(",");

/** `16.1%` — one decimal, the precision every rate on the site uses. */
export const percent = (value: number) => `${d3.format(".1f")(value)}%`;

/** `1,470` */
export const count = (value: number) => grouped(Math.round(value));

/** `$6,503` */
export const usd = (value: number) => `$${grouped(Math.round(value))}`;

/** `6.5k` — for axis ticks where magnitude beats digits. */
export const compact = (value: number) =>
  Math.abs(value) >= 1000 ? `${d3.format(".1~f")(value / 1000)}k` : d3.format(".0f")(value);

/** `+14.4pp` / `−5.7pp` — difference from baseline, with a real minus sign. */
export const points = (value: number) =>
  `${value >= 0 ? "+" : "−"}${d3.format(".1f")(Math.abs(value))}pp`;
