# Service Usage Dashboard

The page an operations lead opens first each morning: 30 days of usage for 8 services, and what needs attention.

- **API:** `GET /api/usage` (Express) reads `service-usage.json`, cleans it and reports every data issue it finds.
- **Dashboard:** React + TypeScript. It has three KPIs (total requests, error rate, **needs attention**), a daily usage
  chart, a per-service table with search, and filters for service and date range.
- **Data:** 6 problems found in the file. Each is handled by a general rule, nothing is dropped silently, and missing
  data is never filled in ([details](#data-issues-and-how-theyre-handled)).
- **Scope:** the core plus all three stretches (date range + search, the page flags a worsening service, tests).

## Run it

Requires **Node.js 20.19+ or 22.12+**.

```bash
npm install
npm run dev        # API on :3001 + dashboard on http://localhost:5173 (one command)
```

| Command | What it does |
|---|---|
| `npm run dev` | API + Vite dev server together (`concurrently`); Vite proxies `/api` |
| `npm start` | Builds the frontend, then serves dashboard **and** API from one Express process on `PORT` (default 3001), for deployment |
| `npm test` | Vitest: 24 tests |
| `npm run typecheck` | `tsc --noEmit` |

Set `USAGE_DATA_PATH` to point the API at another data file.

## Tech stack

React 19 + TypeScript, Vite, Tailwind CSS v4 and Recharts on the frontend. Node.js + Express 5 on the backend, run with
`tsx`, so there's no build step. Vitest for tests. No database: the JSON file is read on each request.

## What's on the page

- **Header:** title, the selected range, and **filters for service and date range**. Date presets are the last 7, 14
  or 30 days, counted back from the last day *in the data* (the data is historical). A custom range is limited to the
  data's period.
- **KPIs:**
  - *Total requests*, with the daily average.
  - *Error rate*: total errors ÷ total requests, so busy services count for more.
  - *Needs attention*: the number of services whose error rate in the latest 7 days of data is at least 1.5× the 7
    days before, with a "View" link. This uses the latest data whatever the date range, because it answers "what
    should I look at today?". With this data it flags **search**: 0.84% → 2.70% (3.2×), and p95 latency
    264 ms → 1,102 ms.
- **Usage trends:** you can switch between *Requests* (daily bars stacked by service, so a missing record is a missing
  segment, never a zero or a guessed value) and *Error rate* (one line per service, which makes the search problem
  obvious). Days with missing records get a faded bar and an "Incomplete" marker.
- **Service breakdown:** status badge, requests, share, a 30-day mini trend line, error rate, median p95 and cost.
  **Search** by service or region. Click a row to drill into that service's day-by-day table.
- A skeleton loading state that matches the real layout (no jump when data arrives), plus error (with retry) and empty
  states. Responsive down to phone width.

## API

`GET /api/usage` returns `200`:

```jsonc
{
  "records": [{ "date": "2026-10-01", "service": "auth-api", "region": "ap-south-1",
                "requests": 179502, "errors": 263, "p95_ms": 89, "cost_usd": 39.13 }],  // null = missing/invalid
  "services": ["auth-api", "..."],
  "period": { "start": "2026-10-01", "end": "2026-10-30", "days": 30 },
  "dataQuality": { "sourceRecordCount": 241, "cleanRecordCount": 239,
                   "issues": [{ "type": "duplicate_record", "sourceIndex": 90, "message": "..." }] }
}
```

If the file can't be read, isn't valid JSON or isn't an array, it returns `500 { "error": "..." }`. Unknown `/api/*` routes return a JSON 404.
The full issue log is in the API response for developers. The dashboard only shows short notes where an issue changes a number on screen.

## Data issues and how they're handled

| Issue found | Record | Handling |
|---|---|---|
| Exact duplicate row | payments-api, Oct 12 | Counted once |
| Service name in different case: `Payments-API` | Oct 19, row 151 | Normalised (trim + lowercase) |
| After normalising, that row **conflicts** with the real payments-api row for Oct 19 (588k vs 95k requests) | Oct 19, row 151 | First row kept; the conflicting row is left out of totals rather than guessing which is right |
| **Missing record:** web-gateway has no Oct 19 row | Oct 19 | Reported and never filled in. The chart marks the day "Incomplete" and the table shows "29/30 days" |
| `p95_ms: null` | media-resize Oct 5, auth-api Oct 15 | Row kept; skipped only in latency figures |
| Negative cost `-130.28` | search, Oct 9 | Treated as missing (no sign flip) and excluded from cost. Totals marked `*` |

Row 151 is almost certainly web-gateway's missing Oct 19 data with the wrong service name. It sits where
web-gateway's row would normally be in the file, and its numbers match web-gateway's usual range. I **didn't**
relabel it, because that would be a guess. It's documented so someone can confirm it with the data owner.

The rules in `server/cleanUsage.ts` are general, not fixes for these specific rows. They also cover invalid or
impossible dates, missing service names, non-numeric or negative counts, and errors greater than requests. **Every
change, exclusion or gap is logged in `dataQuality.issues`.**

Checked and not counted as issues: weekend volume is about 40% lower (a normal weekly pattern for every service). The
search error and latency spike from Oct 26 looks like a real problem, not bad data, so it is kept and flagged.

## How I checked my work

- **I recalculated the KPIs separately from the raw JSON** with a short Node script, outside the app code.
  - All services, 30 days: 44,229,319 requests, 0.38% error rate, $16,713.25 cost.
  - search: 6,930,654 requests, 1.14%. web-gateway: 15,859,181 requests, 0.10%.
  - Last 7 days: 10,454,127 requests, 0.60%. Oct 10–15: 8,557,624 requests, 0.29%.
  - The search insight: 0.84% → 2.70%.
  - The dashboard matched every number exactly.
- **I clicked through every control in headless Chrome:**
  - the service filter and "Clear"
  - each date preset and a custom range
  - search, including no matches
  - drill-down by clicking a table row, and the "View search" link
  - the chart toggle and tooltips (Oct 19 shows "7 of 8 services reported")
  - the empty state (API pointed at `[]`) and the error state (API stopped)
  - desktop and mobile widths
  - no console errors in any of these
- **I looked at the screenshots, not just the numbers.** That caught a real bug: my first stacked *area* chart made
  web-gateway's missing day look like a total outage, so I switched to stacked bars.
- **24 automated tests:**
  - Data cleaning: duplicates, conflicting rows, null and negative values, invalid dates, gaps, empty and non-array input.
  - The API, against the real file, plus file, JSON and 404 errors, and production static serving.
  - KPIs, filtering, the date range, search, the daily series with missing days, worsening detection and colour assignment.

## What I'd change with more time

Add a small, reviewed **corrections file** (e.g. "row 151 → web-gateway"), applied on the server and recorded in the
issue log, so confirmed fixes go into the totals instead of the row just being excluded. Right now web-gateway is
missing about 588k requests on Oct 19 because of this.

## Project structure

```
service-usage.json            Source data (unchanged)
shared/                       Types + date helpers used by server and client
server/
  index.ts                    Starts the server (API only, or API + built dashboard with --production)
  app.ts                      Express app: GET /api/usage, errors, optional static serving
  cleanUsage.ts               Validation, normalisation, de-duplication, gap detection
  *.test.ts
client/src/
  App.tsx                     Page composition only
  api/usageApi.ts             fetchUsage()
  hooks/                      useUsageData (load/retry) · useDateRange · useDashboardData (derived view data)
  lib/                        Pure, unit-tested logic: metrics, dateRange, colors, format
  components/
    ui/                       Reusable building blocks: Card, DataTable, Badge, Select, SearchInput,
                              SegmentedControl, Skeleton, Sparkline, StatePanel, Icons
    layout/DashboardHeader    Hero header with filters
    dashboard/                KpiSummary, KpiCard, NeedsAttentionCard, UsageTrendsCard, UsageChart, ChartTooltip,
                              ServiceBreakdownCard, ServiceSummaryTable, DailyServiceTable,
                              ServiceFilter, DateRangeFilter, DashboardStates
```

Data cleaning happens on the server. Display calculations are pure functions in `client/src/lib`. Components only
render. Imports use the aliases `@/` (client/src) and `@shared/`.

## Known limitations

- The conflicting `Payments-API` row is excluded, not fixed (see above).
- The API sends the whole dataset at once, with no pagination or server-side filtering. That's fine for 241 rows.
- The worsening rule is a simple fixed rule (latest 7 days vs the 7 before, at least 1.5× error rate). It doesn't account for volume or statistical significance.
- There are 8 fixed series colours. A 9th service would get a neutral grey. Light theme only.
