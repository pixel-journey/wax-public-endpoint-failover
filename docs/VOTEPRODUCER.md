# voteproducer

> **Trust:** `educational-reference`. `src/voteProducer.ts` does not broadcast.

| Mode | `proxy` | `producers` |
| --- | --- | --- |
| **proxy** | Account name | Must be **empty** |
| **direct** | Empty | Sorted unique names, max **30** |
| **abstain** | Empty | Empty |

Proxy **and** a non-empty producer list in one action is refused here so a UI cannot send a contradictory vote.

`uiToggleIsNotVote` is always true: a checked box is not weight on-chain until a signed transaction is irreversible ([wax-offline-transaction-queue](https://github.com/pixel-journey/wax-offline-transaction-queue)).

Producer table reads: [PRODUCERS.md](PRODUCERS.md). Official: [WAX voting](https://docs.wax.io/learn/voting).

## What this page will not claim

- Live vote weight or BP rankings.
- That every wallet sorts producers the same way before sign (this builder sorts ascending).
- A broadcast.
