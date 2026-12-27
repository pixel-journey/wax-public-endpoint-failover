# Origin health score (chain family)

> **Trust:** `educational-reference`. `src/originHealth.ts` does not fetch.

| Input | Effect on score |
| --- | --- |
| Missing / wrong `chain_id` | **unusable**, `mayPush: false` |
| Head older than **180** s | Stale — do not push |
| HTTP 429 / 5xx | Heavy penalty + optional 8s cooldown |
| Fresh WAX head | **healthy** |

`rankByHealth` sorts by score for endpoint switcher lists. Still walk **sequentially** — never fan out probes in parallel ([docs/ENDPOINT-SWITCHER.md](ENDPOINT-SWITCHER.md)).

Host flow:

1. `buildGetInfo(origin)` → unsent POST
2. Host fetches one origin at a time
3. `scoreOrigin({ origin, info, nowSec, lastStatus })`
4. Prefer `mayPush === true` before `push_transaction` / `session.transact`

## What this page will not claim

- Live latency measurements from this CI.
- That every guild publishes the same head time format forever.
- A network call from this repository.
