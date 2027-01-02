// Draws the last year of GitHub contributions as assets/contributions.svg.
import { writeFileSync } from "node:fs";

const user = "bastianjsx";
const colors = ["#1a2158", "#3443a0", "#6b7fe6", "#b9c6ff", "#ffd98a"];
const pitch = 15, left = 54, top = 46;

const res = await fetch(`https://github.com/users/${user}/contributions`);
if (!res.ok) throw new Error(`GitHub returned ${res.status}`);
const html = await res.text();

const days = [...html.matchAll(/<td[^>]*data-date[^>]*>/g)]
  .map(([tag]) => ({
    date: tag.match(/data-date="([\d-]+)"/)[1],
    level: Number(tag.match(/data-level="(\d)"/)?.[1]),
  }))
  .sort((a, b) => a.date.localeCompare(b.date));
// Keep the previous image if GitHub changes its markup.
if (days.length < 300 || days.some((d) => !(d.level in colors)))
  throw new Error("Could not read the contribution calendar");

const start = new Date(days[0].date);
const offset = start.getUTCDay();
const cells = [], months = [];
let lastMonth = -1, lastLabelWeek = -9;

days.forEach(({ date, level }) => {
  const d = new Date(date);
  const index = Math.round((d - start) / 864e5) + offset;
  const week = Math.floor(index / 7);
  const x = left + week * pitch, y = top + (index % 7) * pitch;
  cells.push(`<rect x="${x}" y="${y}" width="11" height="11" rx="2.5" fill="${colors[level]}"/>`);
  if (index % 7 === 0 && d.getUTCMonth() !== lastMonth) {
    lastMonth = d.getUTCMonth();
    // A partial first month gives way to the full month after it.
    if (week - lastLabelWeek < 3) months.pop();
    const name = d.toLocaleString("en", { month: "short", timeZone: "UTC" });
    months.push(`<text x="${x}" y="34">${name}</text>`);
    lastLabelWeek = week;
  }
});

const weekdays = [["Mon", 1], ["Wed", 3], ["Fri", 5]]
  .map(([n, i]) => `<text x="20" y="${top + i * pitch + 9}">${n}</text>`);

writeFileSync("assets/contributions.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 172" width="880" height="172" role="img" aria-label="GitHub contributions over the last year">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070922"/><stop offset="1" stop-color="#0f1444"/></linearGradient></defs>
<rect width="880" height="172" rx="12" fill="url(#g)"/>
<g fill="#cfd8ff" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="11">
${[...months, ...weekdays].join("\n")}
</g>
${cells.join("\n")}
</svg>
`);
