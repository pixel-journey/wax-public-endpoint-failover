# Education — the next https origin, then stop

> **Rung:** `npm test` builds requests and does not send them.  
> **The test is the rule.** The WAX mainnet chain id below matched `get_info` on `wax.greymass.com` on 2026-11-20. The same string is pinned in [wax-multi-sig-proposal-builder-and-simulator](https://github.com/pixel-journey/wax-multi-sig-proposal-builder-and-simulator).

Official: [docs.wax.io](https://docs.wax.io/) · policy: [POLICY.md](POLICY.md) · choices: [docs/CHOICES.md](docs/CHOICES.md).

## Learning outcomes

| Level | After this file |
| --- | --- |
| Beginner | Accept only the pinned mainnet chain id |
| Intermediate | Explain first-up, five-origin cap, waitMs boundary |
| Masterclass | Separate chain, history, and Alcor host families; refuse HTTP 200 on the wrong chain |
| Operator | Pick public guild vs own node vs Hyperion vs Atomic vs Alcor vs Light vs a directory, and back off a 429 |

---

## Beginner — one scene

| Call | Locked result |
| --- | --- |
| `WAX_MAINNET_CHAIN_ID` | `1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4` |
| `acceptChainInfo` with that id | ok |
| any other `chain_id` | not ok. HTTP 200 from the wrong chain is still the wrong chain. |
| `firstUp` of three origins, only the second marked up | origin `https://wax.cryptolions.io`, `tried` `2` |
| six origins | not ok. The list stops at five. |
| `waitMs(1000, 1200, 1000)` | `800` |
| `waitMs(1000, 2000, 1000)` | `0`. The exact boundary is ready. |

```bash
npm test
```

---

## Intermediate — shapes and families

| Call | Locked result |
| --- | --- |
| chain `get_info` example | `GET https://wax.greymass.com/v1/chain/get_info`, not executed |
| a table limit of `101` | not ok. The example cap is 100. |
| history on `wax.eosphere.io` | the actions URL contains `limit=1` and has no warning |
| a history origin that is not the known list | a warning that tells you to probe history |
| Alcor order book depth `NaN` | not ok |
| an Alcor path on a chain host | a warning that the host is wrong |
| `https://guild.example/wax.json` | ok |
| `bp.json` or `http://` | not ok |

`get_info` is built. This file does not call it. Trust a body only after its `chain_id` matches the string above.

### Host families

| Family | Typical paths |
| --- | --- |
| Chain RPC | `/v1/chain/get_info`, table rows |
| History | `/v2/history/get_actions` |
| Alcor | order book / markets API |

Do not point Alcor paths at a chain RPC host.

---

## Masterclass

### Common mistakes

1. Trusting HTTP 200 without checking `chain_id`.
2. Putting more than five origins in the failover list.
3. Calling Alcor paths on a chain RPC host.
4. Using `http://` for public RPCs (localhost excepted in policy).
5. Claiming a continuous uptime SLA from educational unit tests.
6. Treating `executed: false` builders as proof a node answered.

### Attack → test

| Attack | Lab behavior |
| --- | --- |
| Fork returns 200, wrong chain id | refused |
| Six failover origins | refused |
| Alcor path on chain host | warning |
| Table limit 101 | refused |

### Exercises

1. Wrong chain id, status 200 — accept? (**No**.)
2. `waitMs` when elapsed equals timeout — remaining? (**0**.)
3. Does this lab send `get_info`? (**No**.)
4. Max origins in the failover list? (**5**.)

---

## Operator — seven ways to host a read

The full tradeoff, the security list, and the pages to re-check when a guild rotates are in [docs/CHOICES.md](docs/CHOICES.md). The tested core:

| Call | Locked result |
| --- | --- |
| `picks("wax-balance", false)` | `public-chain` |
| `picks("wax-balance", true)` | `own-nodeos` |
| `covers("own-nodeos", "action-history")` | false. Your node is not Hyperion. |
| `picks("action-history", true)` | `hyperion` |
| `covers("light-api", "all-token-balances")` | true |
| `covers("light-api", "action-history")` | false |
| `picks("nft-sale", false)` | `atomic-api` |
| `covers("atomic-api", "spot-book")` | false |
| `picks("spot-book", false)` | `alcor-http` |
| `picks("guild-health", true)` | `producer-directory` |
| `sameHostList("chain", "hyperion")` | false |
| `refusesFanOut(2)` | true |
| `backoffMs(429, 1)` then 2, 3, 4 | **1000**, **2000**, **4000**, **8000** |
| `backoffMs(404, 1)` | **0**. Switch host. Do not sleep. |
| `keyStaysInWallet()` | true |

---

## What this course will not teach

- Live probing of every guild endpoint
- Private keys or signing
- That the first origin is always healthy in production
- A standing SLA or uptime guarantee
- That every educational repo should grow to this size. Narrow display math stays narrow.
