// Draws this calendar year of GitHub contributions as assets/contributions.svg.
import { writeFileSync } from "node:fs";

const user = "bastianjsx";
const year = new Date().getUTCFullYear();
// One blue at rising strength, so it reads on both light and dark themes.
const blue = "#4f74e8";
const strengths = [0.14, 0.35, 0.55, 0.78, 1];
const pitch = 15, left = 62, top = 24;
const cell = (x, y, level) =>
  `<rect x="${x}" y="${y}" width="11" height="11" rx="2.5" fill-opacity="${strengths[level]}"/>`;

const res = await fetch(
  `https://github.com/users/${user}/contributions?from=${year}-01-01&to=${year}-12-31`,
);
if (!res.ok) throw new Error(`GitHub returned ${res.status}`);
const html = await res.text();

const days = [...html.matchAll(/<td[^>]*data-date[^>]*>/g)]
  .map(([tag]) => ({
    date: tag.match(/data-date="([\d-]+)"/)[1],
    level: Number(tag.match(/data-level="(\d)"/)?.[1]),
  }))
  .sort((a, b) => a.date.localeCompare(b.date));
// Keep the previous image if GitHub changes its markup.
if (days.length < 365 || !days[0].date.startsWith(`${year}-01-01`) || days.some((d) => !(d.level in strengths)))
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
  cells.push(cell(x, y, level));
  if (index % 7 === 0 && d.getUTCMonth() !== lastMonth) {
    lastMonth = d.getUTCMonth();
    // A partial first month gives way to the full month after it.
    if (week - lastLabelWeek < 3) months.pop();
    const name = d.toLocaleString("en", { month: "short", timeZone: "UTC" });
    months.push(`<text x="${x}" y="14">${name}</text>`);
    lastLabelWeek = week;
  }
});

const weekdays = [["Mon", 1], ["Wed", 3], ["Fri", 5]]
  .map(([n, i]) => `<text x="26" y="${top + i * pitch + 9}">${n}</text>`);

const legendY = top + 7 * pitch + 10;
const legend = strengths.map((_, level) => cell(747 + level * pitch, legendY, level));
const legendText = [
  `<text x="${left}" y="${legendY + 9}" font-weight="600">${year}</text>`,
  `<text x="741" y="${legendY + 9}" text-anchor="end">Less</text>`,
  `<text x="824" y="${legendY + 9}">More</text>`,
];

writeFileSync("assets/contributions.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 156" width="880" height="156" role="img" aria-label="GitHub contributions in ${year}">
<g fill="#6c80b8" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="11">
${[...months, ...weekdays, ...legendText].join("\n")}
</g>
<g fill="${blue}">
${[...cells, ...legend].join("\n")}
</g>
</svg>
`);
