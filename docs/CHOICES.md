# Choices — which host, and what you give up

> **Trust label:** `educational-reference`. `src/options.ts` is tested. Nothing here calls a host.

Not every WAX question is the same size. A balance is one chain call. Action history, an NFT inventory, and a spot book are different systems, run by different people, with different failure modes. Giving each of those a one-line helper, and giving a narrow display widget the same page count, hides the choice a developer actually has to make.

This page is that choice. The short table in [API-MAP.md](API-MAP.md) says which path. This page says which *kind of host* you may point that path at, what it will not answer, and how a UI should behave when the host fails.

## The seven options

| Option | You use it for | You pay | It will not do |
| --- | --- | --- | --- |
| Public chain guild | WAX balance, account, CPU/NET/RAM, a limited table read, pushing a transaction the wallet already signed | The guild | History, NFTs, the Alcor book, a health score for every producer |
| Your own nodeos | The same chain questions, on a host you control | You (disk, CPU, a guild or a non-producing node) | It does not become Hyperion because you started `nodeos`. It does not serve AtomicAssets or Alcor. |
| Hyperion | `get_actions` and the rest of the v2 history API, paginated | Whoever runs that indexer | A substitute for `get_currency_balance`. The old nodeos history plugin. An unbounded export. |
| Atomic API | `/atomicassets/v1/...` inventory and templates, `/atomicmarket/v1/...` sales | Whoever runs that API | A full-contract `get_table_rows`. The Alcor spot book. They are different markets. |
| Alcor HTTP | Tickers, order book, AMM pairs on the documented WAX host | Alcor | Chain state. A second API hidden behind the `alcor.exchange` redirect. Instant retries after HTTP 429. |
| Light API | One GET that lists every token balance, plus a smaller account/status API | Whoever runs [eosio_light_api](https://github.com/cc32d9/eosio_light_api#http-api) | Action history. A path you paste onto a chain RPC origin. |
| A producer directory | Whether a guild looks healthy: API, Hyperion, Atomic, p2p, bp.json | The directory operator | Your failover loop. `get_info` on every producer only proves that one node answered. |

`picks` in `src/options.ts` locks the assignment. An own node replaces the public guild for **chain** questions only. History stays Hyperion even if you run nodeos. Light API lists balances and is still not history.

## Security

1. **The key stays in the wallet.** These reads do not take a private key. A form that asks for one is the wrong form. Signing belongs to WharfKit or the user's signer, on a transaction they can read.
2. **Check `chain_id` before you trust a chain body.** HTTP 200 from an EOS node is the wrong chain. The WAX mainnet id pinned in this repo is `1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4`.
3. **One family, one list.** The user may reorder a list and may type a custom `https` origin. That origin joins the list for the family they typed it into. It is not copied onto Hyperion, Atomic, Alcor, or Light.
4. **At most five origins, walked in order, one at a time.** `MAX_IN_FLIGHT` is 1. A page that fires every guild on load is how public endpoints get overloaded.
5. **404 means switch. 429 means wait.** `backoffMs(429, 1)` is **1000**. Attempt 2 is **2000**. Attempt 3 is **4000**. Attempt 4 and after stay at **8000**. `backoffMs(404, 1)` is **0**: do not sleep on a path this host does not serve. Move to the next origin on that family's list.
6. **Always send a limit.** The chain table example refuses a limit above 100. An Alcor book does not need depth 300 just because the docs allow it.
7. **Public origins are `https`, with no user, password, query, or hash.** `http` is only for `localhost` or `127.0.0.1`. A custom origin is a feature. A custom origin that disables the chain-id check is not.
8. **Do not treat a directory as a node.** [status.wax.io](https://status.wax.io/) can name a guild, including blokcrafters, without giving you a hostname that resolves. Read the guild's `wax.json`. Do not invent the host.

## Best practice when a public host dies

Guilds rotate hostnames, stop producing, or take a node down for a window. A UI that baked one origin into the bundle goes blank. The shape that survives:

- Persist the user's order, including a custom origin, per family, in the browser.
- Show which origin answered, and let the user pick another without a reload of the whole app.
- After a 429 or a 5xx, wait `backoffMs` and try **the same** origin once more, then move on.
- After a 404 or a network failure, move on immediately.
- If every origin in that family is down, say so. Do not silently fall across families (a chain host will not grow a history API for the afternoon).
- Cache ABIs and collection schemas. Do not refetch them on every click.

## What to re-read when this page goes stale

Hosts in the older smoke notes (Greymass, Cryptolions, Aloha, Alcor) were up on the dates written next to them. They are not a promise. Re-check these, in this order, before you ship a default list:

| Read this | Why |
| --- | --- |
| [WAX API services](https://docs.wax.io/build/wax-api-services/) | WAX says public availability changes and points discovery elsewhere |
| [Validationcore API report](https://wax.validationcore.io/reports/nodes/api) | Which API nodes answered recently |
| [EOS Nation WAX scorecard](https://validate.eosnation.io/wax/producers/) | API, Hyperion, Atomic, p2p, bp.json in one pass |
| [wax.json / bp.json](https://docs.wax.io/operate/wax-bp/bp-json) and [eosrio/bp-info-standard](https://github.com/eosrio/bp-info-standard) | How a guild publishes its own URLs |
| [Chain API](https://docs.wax.io/apis/chain-api.htm) | `get_info`, balances, tables, ABI |
| [Hyperion v2](https://hyperion.docs.eosrio.io/api/v2/) and the [WAX Hyperion note](https://docs.wax.io/build/api-reference/hyperion-history-api) | History, filters, limits |
| [AtomicAssets HTTP API](https://docs.wax.io/apis/atomic-api.htm) | Assets, schemas, sales |
| [Alcor API](https://docs.alcor.exchange/api) and [market data](https://docs.alcor.exchange/api/market-data) | WAX host, ticker id, depth, 429 |
| [Light API](https://github.com/cc32d9/eosio_light_api#http-api) | `/api/balances`, `/api/account`, `/api/status` |
| [status.wax.io](https://status.wax.io/) | Names, not hostnames |

## What this page will not claim

- That any host above is up right now.
- That a unit test probed one.
- A service level, a certificate pin, or a private relay.
- That running your own node removes the need for Hyperion or AtomicAssets.
