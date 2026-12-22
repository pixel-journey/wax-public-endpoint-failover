# get_abi and ABI cache

> **Trust:** `educational-reference`. `src/abi.ts` does not fetch and does not pack.

Packing an action needs the contract **ABI**. That comes from **chain** `POST /v1/chain/get_abi`. Hyperion history hosts, Atomic API, Alcor, and Light API do not answer it.

After `setcode` / `setabi`, a cached ABI is wrong until refreshed. This lab treats **3600** seconds as a teaching max age and always force-refreshes when a deploy was observed.

## Locked rules

| Rule | Result |
| --- | --- |
| Family | **chain** only (`refusesWrongFamily` for hyperion/atomic/alcor/light) |
| Path | `/v1/chain/get_abi` body `{ account_name }` |
| Account | Antelope name |
| Cache key | `account:abiHash` |
| Age over **3600** s | Stale |
| Deploy observed | Force refresh even if age is fresh |

Confirm `chain_id` on the same origin before you trust the ABI for mainnet packing ([docs/PRODUCERS.md](PRODUCERS.md)).

## What this page will not claim

- A live ABI download.
- That every node keeps identical ABIs during a deploy race — refresh and retry on pack errors.
- That 3600 s is a protocol constant; it is a UI policy in this lab.
