# Hyperion get_actions (browser)

> **Trust:** `educational-reference`. Does not fetch.

Full engine: `src/hyperion.ts` (`buildActions`, filter parse, asc bounds, skip max **1000**).
Browser helper: `src/hyperionActions.ts` — **account is required**.

| Rule | Result |
| --- | --- |
| Host family | **Hyperion** only |
| `account` | **Required** in UI paths |
| Global history (no account) | Refused for browser defaults |
| `limit` | 1–100 |
| `filter` | `contract:action` (see `parseFilter`) |
| `sort=asc` without bound | Refused (Hyperion 400) |
| Legacy `/v1/history/get_actions` | Often disabled on WAX — prefer Hyperion |

Course overview: [HYPERION.md](HYPERION.md). Official: [Hyperion v2](https://hyperion.docs.eosrio.io/api/v2/).
