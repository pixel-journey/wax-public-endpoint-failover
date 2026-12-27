# Hyperion pagination (browser history)

> **Trust:** `educational-reference`. `src/hyperionPage.ts` does not fetch.

| Prefer | Avoid |
| --- | --- |
| `before` / `after` ISO timestamps from the last row | Growing `skip` into the thousands |
| `global_sequence` range when timestamps are missing | Unbounded `sort=asc` |
| `limit` 1–**100** | Full-account dumps |
| Required **account** in the UI | Global history in the browser |

## State machine

1. `initialPage({ account, filter, limit })` — first page, `skip: 0`.
2. Host sends `buildPageRequest(origin, state)` (still unsent until *you* `fetch`).
3. On a full page, `advancePage(state, lastRow, receivedCount)` sets a **time or sequence bound** and resets skip.
4. When `receivedCount < limit`, `done: true` — stop polling.

`prefersSkip` is true only when the state fell back to skip without a cursor — surface that in the UI as "expensive page."

## Why skip is capped at 1000

Deep `skip` makes the indexer walk rows you already displayed. Public Hyperion hosts rate-limit or slow-walk those queries. This lab refuses `skip > 1000` at the `buildActions` layer ([HYPERION.md](HYPERION.md)).

## Family isolation

History origins are the **hyperion** list in the endpoint switcher — not the chain RPC that answered `get_info`. A 404 means try the next Hyperion origin, not Atomic or Light.

## What this page will not claim

- Live row shapes from a specific host.
- That every operator returns `@timestamp` and `global_sequence` on every row.
- A network call from this repository.
