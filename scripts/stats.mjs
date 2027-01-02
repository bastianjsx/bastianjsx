// Draws total contributions and streaks as assets/stats.svg.
import { writeFileSync } from "node:fs";

const user = "bastianjsx";
const firstYear = 2026; // the year the account was created
const today = new Date().toISOString().slice(0, 10);

const days = [];
for (let year = firstYear; year <= Number(today.slice(0, 4)); year++) {
  const res = await fetch(
    `https://github.com/users/${user}/contributions?from=${year}-01-01&to=${year}-12-31`,
  );
  if (!res.ok) throw new Error(`GitHub returned ${res.status}`);
  const html = await res.text();

  const counts = new Map(
    [...html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contribution/g)]
      .map(([, id, n]) => [id, n === "No" ? 0 : Number(n.replaceAll(",", ""))]),
  );
  const found = [...html.matchAll(/<td[^>]*data-date[^>]*>/g)].map(([tag]) => ({
    date: tag.match(/data-date="([\d-]+)"/)[1],
    count: counts.get(tag.match(/\bid="([^"]+)"/)?.[1]),
  }));
  // Keep the previous image if GitHub changes its markup.
  if (found.length < 365 || found.some((d) => d.date <= today && d.count === undefined))
    throw new Error(`Could not read the ${year} contribution calendar`);
  // A day ahead of UTC can already have contributions.
  days.push(...found.filter((d) => d.date <= today || d.count > 0));
}
days.sort((a, b) => a.date.localeCompare(b.date));

const total = days.reduce((sum, d) => sum + d.count, 0);
const first = days.find((d) => d.count > 0)?.date;

let run = [], longest = [];
for (const { date, count } of days) {
  run = count > 0 ? [...run, date] : [];
  if (run.length > longest.length) longest = run;
}
// A quiet today does not end the streak until the day is over.
let end = days.length - 1;
if (days[end].count === 0) end--;
let begin = end;
while (begin >= 0 && days[begin].count > 0) begin--;
const current = days.slice(begin + 1, end + 1).map((d) => d.date);

const format = (date) => new Date(date).toLocaleDateString("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});
const range = (dates) => {
  if (!dates.length) return "";
  const [a, b] = [format(dates[0]), format(dates.at(-1))];
  return a === b ? a : `${a} - ${b}`;
};

// A different blue for each stat: all taken from the sky banner.
const blues = { total: "#4f74e8", current: "#b8cbfa", longest: "#8a98df" };
const side = (x, color, value, label, note) => `<text x="${x}" y="72" font-size="30" font-weight="700" fill="${color}">${value}</text>
<text x="${x}" y="104" font-size="15" fill="${color}">${label}</text>
<text x="${x}" y="130" font-size="12" fill="#6c80b8">${note}</text>`;

writeFileSync("assets/stats.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 170" width="660" height="170" role="img" aria-label="${total} total contributions, current streak ${current.length}, longest streak ${longest.length}">
<g font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" text-anchor="middle">
${side(110, blues.total, total.toLocaleString("en-US"), "Total Contributions", first ? `${format(first)} - Present` : "")}
<text x="330" y="82" font-size="28" font-weight="700" fill="${blues.current}">${current.length}</text>
<text x="330" y="138" font-size="15" font-weight="600" fill="${blues.current}">Current Streak</text>
<text x="330" y="160" font-size="12" fill="#6c80b8">${range(current)}</text>
${side(550, blues.longest, longest.length, "Longest Streak", range(longest))}
</g>
<path d="M220 20v130M440 20v130" stroke="#4f74e8" stroke-opacity=".35"/>
<path d="M347 34.600A42 42 0 1 1 313 34.600" fill="none" stroke="${blues.current}" stroke-width="5" stroke-linecap="round"/>
<path transform="translate(318 14)" fill="${blues.current}" d="M13.500.700s.700 2.600.700 4.800c0 2.100-1.400 3.700-3.400 3.700-2.100 0-3.700-1.700-3.700-3.700l.030-.360C5.200 7.500 4 10.600 4 14c0 4.400 3.600 8 8 8s8-3.600 8-8C20 8.600 17.400 3.800 13.500.700zM11.700 19c-1.800 0-3.200-1.400-3.200-3.100 0-1.600 1-2.800 2.800-3.100 1.800-.400 3.600-1.200 4.600-2.600.400 1.300.600 2.700.600 4.100 0 2.600-2.200 4.700-4.800 4.700z"/>
</svg>
`);
