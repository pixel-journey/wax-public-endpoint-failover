# Security — public endpoint failover

## Closed in tests

| Issue | Behavior |
| --- | --- |
| Wrong `chain_id` | refused even if HTTP would be 200 |
| More than **five** origins | refused |
| `http://` public / `bp.json` | refused |
| Table limit 101 | refused (cap **100**) |
| Alcor depth `NaN` | refused |
| Alcor path on chain host | warning (wrong family) |
| Pinned mainnet id | `1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4` |
| Fan-out | `refusesFanOut(2)` is true. `MAX_IN_FLIGHT` is **1**. |
| Own node used as history | `covers("own-nodeos", "action-history")` is false |
| Light API used as history | `covers("light-api", "action-history")` is false |
| Chain and Hyperion on one list | `sameHostList("chain", "hyperion")` is false |
| HTTP 429 | wait **1000**, then **2000**, then **4000**, then stay at **8000** |
| HTTP 404 | wait **0** and switch host |
| Private key | `keyStaysInWallet()` is true. These builders take none. |

The option matrix and the backoff live in [docs/CHOICES.md](docs/CHOICES.md).

## Not closed (production)

| Concern | Guidance |
| --- | --- |
| Live health | Unit tests do not probe the network |
| TLS / cert pinning | Outside this lab |
| History capability | Unknown hosts only warn — still probe before production use |
| Secrets | No keys in request builders. Signing stays in the wallet. |
| Continuous SLA | Educational only — no uptime guarantee |
| A custom origin | Allowed, on that family's list only, and still subject to the chain-id check when the family is chain |

## Attack angles

1. Accepting a forked chain that returns 200 with a different id.
2. Mixing Alcor and chain hosts so paths hit the wrong service.
3. Treating unsent builders (`executed: false`) as proof a node answered.
4. Shipping more than five failover origins without a priority policy.
5. Using plain `http://` for public RPCs (localhost excepted in policy).
6. Firing every guild at once because one of them might be slow.
7. Retrying a 404 on the same host, or retrying a 429 with no wait.
8. Asking the user to paste a private key into an endpoint field.

## Honesty limits

Requests are built with `executed: false`. No standing SLA.

| Sibling | Distinction |
| --- | --- |
| [msig simulator](https://github.com/pixel-journey/wax-multi-sig-proposal-builder-and-simulator) | Same pinned mainnet chain id |
| [offline queue](https://github.com/pixel-journey/wax-offline-transaction-queue) | FIFO local queue, not RPC |

[docs.wax.io](https://docs.wax.io/) · [POLICY.md](POLICY.md) · [WharfKit](https://wharfkit.com/).
