# Hyperion — action history, not a second chain

> **Trust label:** `educational-reference`. `src/hyperion.ts` builds the query and does not send it.

A chain node answers `get_info`, a balance, and a table. It does not keep an action index. Hyperion is that index, written by someone else, on a different host. On 2026-10-25 `https://wax.eosrio.io/v2/health` returned 200 and `get_actions` on that same host returned 404. Greymass returned 404 for history. The host that is up for chain state can be the wrong host for this page.

Official parameter names: [Hyperion v2](https://hyperion.docs.eosrio.io/api/v2/). WAX's pointer at that API: [Hyperion history](https://docs.wax.io/build/api-reference/hyperion-history-api).

## What to call

| You have | Call | Do not |
| --- | --- | --- |
| An account, and you want its transfers | `GET /v2/history/get_actions` with `account` and `filter` | `get_table_rows`, Light API, or a chain RPC path |
| One transaction id you already know | `GET /v2/history/get_transaction?id=` | A search. The id is 64 hex characters. |
| A WAX balance | Chain `get_currency_balance` | History. `historyIsWrongTool("wax-balance")` is true. |
| Every producer, or "all actions" | A directory, or don't | `filter=*` and a missing `account`. Both are scans. |

The tested transfer page, unsent:

```http
GET https://wax.eosphere.io/v2/history/get_actions?account=eosio&filter=eosio.token:transfer&limit=20&sort=desc
```

That origin returned 200 for `limit=1` on 2026-10-25, and `get_info` there was WAX mainnet. It is an example, not a promise.

## Filters

A part is `contract:action`. `*` is allowed on one side. `!` in front excludes that part. Commas combine them, and this lab allows at most five.

| Filter | Result |
| --- | --- |
| `eosio.token:transfer` | one action |
| `eosio.token:*` | every action on that contract |
| `!eosio.token:transfer` | exclude those transfers |
| `*` or `*:*` | refused. That is a full scan. |

Action and contract names follow the Antelope name rule: `a-z`, `1-5`, `.`, length 1–12.

## Sort, and the 400 you can avoid

Hyperion's own docs reject `sort=asc` and `sort=1` with HTTP 400 unless the query is bounded by `after`, `before`, `block_num`, or `global_sequence`. Unbounded ascending reads are expensive. `refusesUnboundedAsc` is true for `{ sort: "asc" }` and `buildActions` will not emit that URL.

`sort=desc` and `sort=-1` are the normal page. They still should carry an `account` and a `filter`.

`after` and `before` are UTC ISO-8601 (`2026-01-01T00:00:00Z`). If both are set, `after` must be earlier than `before`. `block_num` and `global_sequence` look like `from-to`, and the start must not pass the end.

## Pages

| Rule | This lab |
| --- | --- |
| `limit` | integer 1–100. Hyperion does not publish one universal maximum. 100 is our cap so a UI cannot ask for a dump. |
| `skip` | integer 0–1000. A deeper skip is refused. |
| Next page | `nextCursor` returns `{ after: lastTimestamp }` when you have one. It falls back to `{ skip: skip + limit }` only when you do not. |

Prefer `after`. `skip` tells the indexer to walk rows you already saw.

A query with no `account` still builds, and the `why` string says it is global history. Do not run that from a browser.

## Security and load

1. History has its own origin list. Do not prefix `/v2/history` onto the chain RPC that just served `get_info`.
2. One request in flight. A 429 waits. A 404 switches host. Those numbers live in [CHOICES.md](CHOICES.md).
3. Check `chain_id` on a history origin before you trust the actions. A history process can sit in front of the wrong chain.
4. Do not poll `get_actions` on a timer with no cursor. Store the last timestamp and pass it as `after`.
5. Do not use history to decide a balance, a RAM quota, or an NFT inventory. Those go stale in different ways, and the chain or Atomic API is the source.
6. `get_transaction` is one id. It is not a search box.
7. No private key is part of these query strings.

## What to re-read

| Page | Why |
| --- | --- |
| [Hyperion v2](https://hyperion.docs.eosrio.io/api/v2/) | Parameter names, the ascending-scan guard, `checkLib`, `simple` |
| [WAX Hyperion note](https://docs.wax.io/build/api-reference/hyperion-history-api) | Where WAX points operators |
| [EOS Nation scorecard](https://validate.eosnation.io/wax/producers/) | Which guilds actually serve Hyperion this week |
| [Validationcore](https://wax.validationcore.io/reports/nodes/api) | API nodes, separate from history |

`checkLib=true` makes Hyperion call `get_info` before it answers, so you can see whether an action is reversible. It is slower. This lab does not add it by default. `simple=true` adds an `irreversible` field. Neither is required to page an account.

## What this page will not claim

- That `wax.eosphere.io` is up now.
- A maximum `limit` Hyperion itself did not publish. The cap of 100 is this lab's.
- That `/v2/health` implies `/v2/history/get_actions` works on that host. The 2026-10-25 eosrio note is the counterexample.
