# Reading a contract table without a silent scan

> **Trust:** `educational-reference`. `src/tableRows.ts` builds the POST and does not send it.

`get_table_rows` is a **chain** call. Hyperion, Atomic, Light API, and Alcor do not answer it. Putting `/v1/chain/get_table_rows` on a history host is a wrong-family call.

## Locked, unsent body

```http
POST https://wax.greymass.com/v1/chain/get_table_rows
{
  "json": true,
  "code": "eosio.token",
  "scope": "eosio",
  "table": "accounts",
  "limit": 1
}
```

That is one account's token row shape for the example scope. It is not a live balance. Before a transfer, still use `get_currency_balance` or re-read the symbol you will move.

## Rules this lab locks

| Rule | Result |
| --- | --- |
| `limit` omitted | Refused. Omitting limit on a public node risks a large read. |
| `limit` **101** | Refused. Cap is **100**. |
| `limit` **1–100** | Allowed. |
| `reverse: true` with no `lower_bound` | Refused. Reverse without a bound still walks a large range. |
| `reverse: true` with a bound | Allowed. |
| `more: true` and empty `lower_bound` | `nextPageNeedsBound` is true. That is not a second page. |
| Family `hyperion` / `atomic` / `light` / `alcor` | `tableRowsWrongFamily` is true. |

`code`, `scope`, and `table` must be Antelope names. `index_position` when set is 1–16. `key_type` when set is one of the known table key types (`name`, `i64`, …).

## Pagination

1. Request page one with `limit` and, when you know it, a `lower_bound`.
2. If the response says `more` is true, take the last row's primary key and pass it as `lower_bound` on the next call.
3. Do not loop until `more` is false on a public guild node for a wide table. Prefer a scope that is already the account you care about.

## How this sits next to other reads

| Need | Call |
| --- | --- |
| One token balance for a transfer | Chain `get_currency_balance` or Light API, then chain re-read |
| Action history | Hyperion `get_actions` — [docs/HYPERION.md](HYPERION.md) |
| NFT listings | AtomicMarket sales API — not a table dump of `atomicmarket` |
| Is the node fresh? | `get_info` — [docs/PRODUCERS.md](PRODUCERS.md) |

## Security

- No private key in the body.
- One table request in flight. A 429 waits; it does not fan out to Hyperion looking for the same path.
- Show the origin. Let the user replace it.
- Do not poll a full table on a timer.

## What this page will not claim

- That any host answered today.
- A live row from `eosio.token`.
- That limit 100 is a protocol maximum (nodes may set their own caps; this lab's educational max is 100).
