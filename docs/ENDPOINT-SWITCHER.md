# Endpoint switcher (custom origins + failover)

> **Trust:** `educational-reference`. `src/endpointSwitcher.ts` does not open sockets.

Public guild nodes **rotate, rate-limit, and sometimes go offline**. A production UI should:

1. Keep a **short ordered list** (1–5) **per API family** (chain, Hyperion, Atomic, Alcor, Light, directory).
2. Let the user **type a custom origin** into the list for **that family only**.
3. On **404 / transport failure / 5xx**, advance to the next origin **in the same family**.
4. On **429**, **stay** on the same origin and back off (1s → 2s → 4s → 8s).
5. **Never** fan out parallel probes on page load (`MAX_IN_FLIGHT = 1`).
6. For **chain** hosts, require `get_info.chain_id` = WAX mainnet before trusting balances or TAPOS.

## Why families stay separate

| Family | Answers | Does not answer |
| --- | --- | --- |
| **chain** | balances, `get_account`, `get_info`, tables, ABI | action history, NFT inventory |
| **hyperion** | action history | balances (use chain) |
| **atomic** | assets, sales | Alcor book |
| **alcor** | spot book | chain state |
| **light** | all token balances in one GET | history |

A custom Hyperion URL must **not** be copied onto the chain list. `addCustomOrigin` refuses a mismatched `typedFor` label.

## Host UI sketch

```ts
import {
  buildFamilyList,
  addCustomOrigin,
  selectOrigin,
  advanceOnFailure,
  activeOrigin,
  waitMsAfterStatus,
  serializeList,
  deserializeList,
  persistenceKey,
} from "../src/endpointSwitcher";

let chain = buildFamilyList({
  family: "chain",
  origins: [
    "https://wax.greymass.com",
    "https://wax.eosrio.io",
  ],
});
if (!chain.ok) throw new Error(chain.reason);

// User pastes their own node:
const custom = addCustomOrigin({
  list: chain.list,
  typed: "https://my-wax-node.example",
  typedFor: "chain",
});
if (custom.ok) chain = custom;

// Persist (no credentials — parseOrigin already refuses userinfo):
localStorage.setItem(persistenceKey("chain"), serializeList(chain.list));

// Request failed with 404 → try next in list:
const next = advanceOnFailure({ list: chain.list, status: 404 });
if (next.ok && next.switched) {
  chain = next;
  // retry against activeOrigin(chain.list)
}

// 429 → wait, same host:
await sleep(waitMsAfterStatus(429, attempt));
```

Before treating a chain origin as healthy, run `acceptChainInfo` from `src/failover.ts` on `get_info`.

## Security

- Origins with `@`, query, hash, or non-root path are **refused** (`parseOrigin`).
- Public hosts must be **https**; `http` only for localhost.
- Wallet keys never go to these read APIs — `keyStaysInWallet()`.
- Do not probe every BP’s `get_info` to “score” health; use a directory for guild scores — [PRODUCERS.md](PRODUCERS.md).

## What this page will not claim

- A live list of currently healthy public endpoints (operators change them).
- That every community mirror stays online forever.
- A network call from this repository.

Related: [CHOICES.md](CHOICES.md) · [API-MAP.md](API-MAP.md) · [USAGE-EXAMPLES.md](USAGE-EXAMPLES.md) · official discovery: [WAX API services](https://docs.wax.io/build/wax-api-services/) · [Validationcore](https://wax.validationcore.io/reports/nodes/api) · [status.wax.io](https://status.wax.io/)
