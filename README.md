# wax-public-endpoint-failover

> **Trust label:** `educational-reference`  
> **Status:** Core complete · choices pass 2026-12-16

Which WAX API to call, which kind of host may answer it, and how a UI fails over without stampeding the next guild.

Walk at most five https origins, in order, and stop at the first one marked up. A custom origin is allowed, on that family's list only. `get_info.chain_id` must be WAX mainnet before a chain origin is trusted. The demo page does not call hosts by default.

`rankOrigins` lists each origin with `isUp` for endpoint switcher UIs. `firstUp` still returns only the chosen origin and how many were tried. `src/options.ts` says an own node covers a balance and does not cover history, and that a 429 waits 1s, 2s, 4s, then 8s.

The course is [EDUCATION.md](EDUCATION.md). The choice, the security rules, and the sources to re-check are [docs/CHOICES.md](docs/CHOICES.md). `npm test` builds the requests and does not send them.

```bash
npm test && npm run dev
```

[POLICY.md](./POLICY.md) · [docs/API-MAP.md](docs/API-MAP.md) · [docs/USAGE-EXAMPLES.md](docs/USAGE-EXAMPLES.md)

MIT — Pixel Journey
