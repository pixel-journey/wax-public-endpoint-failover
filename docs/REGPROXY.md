# regproxy

> **Trust:** `educational-reference`. `src/regProxy.ts` does not broadcast.

| Action | Role |
| --- | --- |
| `regproxy` | Account opts **in** (`isproxy: true`) or **out** as a proxy |
| `voteproducer` | Voter sets `proxy` to that account **or** lists producers |

`regProxyIsNotVoteproducer` is always true. Turning on proxy mode does not select BPs. Proxied voters still need [VOTEPRODUCER.md](VOTEPRODUCER.md). Claims: [CLAIMREWARDS.md](CLAIMREWARDS.md).

## What this page will not claim

- Live proxied vote weight.
- A recommended proxy list.
- A broadcast.
