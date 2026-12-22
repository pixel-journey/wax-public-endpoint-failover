# claimrewards

> **Trust:** `educational-reference`. `src/claimRewards.ts` does not broadcast.

| Field | Rule |
| --- | --- |
| `owner` | Antelope name; signs the claim |
| Amount | **Not** a client field — contract pays from chain state |
| UI badge | Not a wallet balance until claim is irreversible |

Pairs with [VOTEPRODUCER.md](VOTEPRODUCER.md). Finality: [wax-offline-transaction-queue](https://github.com/pixel-journey/wax-offline-transaction-queue).

## What this page will not claim

- Live claimable WAX for any account.
- That every Antelope chain uses the same reward schedule.
- A broadcast.
