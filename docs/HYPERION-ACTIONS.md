# Hyperion get_actions

> **Trust:** `educational-reference`. `src/hyperionActions.ts` does not fetch.

| Rule | Result |
| --- | --- |
| Host family | **Hyperion** only — not chain, Atomic, Alcor, Light |
| `limit` | **Required**, 1–100 |
| `account` | Antelope name |
| `filter` | Optional `contract` or `contract:action` |
| `sort` | `asc` / `desc` (default desc) |
| Legacy chain history | Often disabled on WAX public nodes — do not rely on `/v1/history/get_actions` |

Page with `skip` or time bounds (`after` / `before`). Do not omit `limit` and pull an account's full history from a public mirror.

Related: [TABLE-ROWS.md](TABLE-ROWS.md) for chain tables; push-status `get_transaction` on [wax-offline-transaction-queue](https://github.com/pixel-journey/wax-offline-transaction-queue).

Official: [Hyperion v2 API](https://hyperion.docs.eosrio.io/api/v2/).
