# wax-public-endpoint-failover

> **Trust label:** `educational-reference`  
> **Status:** Core complete · choices · Hyperion · producers · table-rows · get_abi · browser history · voteproducer · claimrewards · regproxy · endpoint switcher · Light API · Hyperion pagination · origin health 2026-12-27

A 429 that is `7` seconds old still costs `25` points. At `8` seconds the score is back to `100`. [SEVEN-SECONDS.md](SEVEN-SECONDS.md).

Which WAX API to call, which kind of host may answer it, and how a UI fails over without stampeding the next guild.

Walk at most five https origins, in order, and stop at the first one marked up. A custom origin is allowed, on that family's list only — [docs/ENDPOINT-SWITCHER.md](docs/ENDPOINT-SWITCHER.md). Pure health bands from `get_info` + 429 cooldown — [docs/ORIGIN-HEALTH.md](docs/ORIGIN-HEALTH.md). `get_info.chain_id` must be WAX mainnet before a chain origin is trusted. The demo page does not call hosts by default.

`src/producers.ts` builds unsent `get_info` and `get_producers` (limit max **50**). A head older than **180** seconds is stale and must not take a push. A URL with a path, including `bp.json`, is a website, not a chain origin. Course: [docs/PRODUCERS.md](docs/PRODUCERS.md).

`src/voteProducer.ts` builds unsigned `eosio::voteproducer` — proxy **or** producer list, not both. A UI toggle is not a vote. Course: [docs/VOTEPRODUCER.md](docs/VOTEPRODUCER.md).

`src/regProxy.ts` builds unsigned `eosio::regproxy` — opt in/out as proxy; **not** a vote. Course: [docs/REGPROXY.md](docs/REGPROXY.md).

`src/claimRewards.ts` builds unsigned `eosio::claimrewards` — **no** client amount field. Course: [docs/CLAIMREWARDS.md](docs/CLAIMREWARDS.md).

`src/tableRows.ts` builds unsent `get_table_rows`. **limit is required** (1–**100**). `reverse` without `lower_bound` is refused. A second page needs the last primary key as `lower_bound`, not `more:true` alone. Hyperion is the wrong family. Course: [docs/TABLE-ROWS.md](docs/TABLE-ROWS.md).

`src/abi.ts` builds unsent `get_abi` on the **chain** family only. Cache max age **3600** s; force refresh after deploy. Hyperion is the wrong family. Course: [docs/ABI.md](docs/ABI.md).

`src/lightApi.ts` builds unsent Light API GETs for multi-token **balances**, tokenbalance, account, status — and **refuses** `/api/key`. Course: [docs/LIGHT-API.md](docs/LIGHT-API.md).

`src/hyperionPage.ts` pages account history with **time / global_sequence bounds** preferred over deep `skip` — [docs/HYPERION-PAGINATION.md](docs/HYPERION-PAGINATION.md).

`rankOrigins` lists each origin with `isUp` for endpoint switcher UIs. `firstUp` still returns only the chosen origin and how many were tried. `src/endpointSwitcher.ts` owns per-family lists, custom origin isolation, advance-on-404, and localStorage serialize helpers. `src/options.ts` says an own node covers a balance and does not cover history, and that a 429 waits 1s, 2s, 4s, then 8s. `src/hyperion.ts` builds `get_actions` and refuses an unbounded ascending scan, a `*` filter, a limit above 100, and a skip above 1000. `src/hyperionActions.ts` requires **account** for browser history — [docs/HYPERION-ACTIONS.md](docs/HYPERION-ACTIONS.md).

The course is [EDUCATION.md](EDUCATION.md). Host choices are [docs/CHOICES.md](docs/CHOICES.md). History queries are [docs/HYPERION.md](docs/HYPERION.md). `npm test` builds the requests and does not send them.

```bash
npm test && npm run dev
```

[POLICY.md](./POLICY.md) · [docs/API-MAP.md](docs/API-MAP.md) · [docs/USAGE-EXAMPLES.md](docs/USAGE-EXAMPLES.md) · [docs/ENDPOINT-SWITCHER.md](docs/ENDPOINT-SWITCHER.md) · [docs/ORIGIN-HEALTH.md](docs/ORIGIN-HEALTH.md) · [docs/LIGHT-API.md](docs/LIGHT-API.md) · [docs/HYPERION-PAGINATION.md](docs/HYPERION-PAGINATION.md)

MIT — Pixel Journey
