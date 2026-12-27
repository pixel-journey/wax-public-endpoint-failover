# Light API reads

> **Trust:** `educational-reference`. `src/lightApi.ts` does not open a socket.

| Path | Use |
| --- | --- |
| **`GET /api/balances/{account}`** | Every token balance the indexer knows for that account |
| **`GET /api/tokenbalance/{account}/{contract}/{SYMBOL}`** | One contract + symbol |
| **`GET /api/account/{account}`** | Light account overview |
| **`GET /api/status`** | Operator health (not chain `get_info`) |
| **`/api/key/...`** | **Refused** in this lab |

Light API is the **`light` family** in the endpoint switcher — not chain, not Hyperion. Custom origins stay on that family only — [ENDPOINT-SWITCHER.md](ENDPOINT-SWITCHER.md).

## When to use Light vs chain

| Need | Prefer |
| --- | --- |
| All token balances in one shot | **Light** `/api/balances` |
| Single WAX balance you will assert in a tx | **Chain** `get_currency_balance` (same node you trust for TAPOS) |
| Action history | **Hyperion** |
| NFT inventory | **Atomic API** |

`keyStaysOutOfLightApi` is **true**. A form that asks for a key to "look up balances" is the wrong product — use the account name the user already signed in with.

## Host sketch

```ts
import { buildBalancesRequest, refuseKeyLookupPath } from "../src/lightApi";
import { activeOrigin } from "../src/endpointSwitcher";

// lightList is a FamilyList for family: "light"
const built = buildBalancesRequest({
  origin: activeOrigin(lightList),
  account: "alice",
});
if (!built.ok) throw new Error(built.reason);
// host fetch(built.request.url) — this lab does not fetch
```

On 429, back off on the **same** origin; on 404, advance within the light list only.

Official: [eosio_light_api HTTP API](https://github.com/cc32d9/eosio_light_api#http-api). Public hosts change — re-check discovery sources in [CHOICES.md](CHOICES.md).

## What this page will not claim

- That any Light host is up right now.
- That Light balances are as authoritative as a chain node for settlement.
- A network call from this repository.
