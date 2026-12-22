# Is this chain node usable?

> **Trust:** `educational-reference`. `src/producers.ts` builds the POST and interprets a fixture. It does not call a host.

A producer website, a `bp.json`, and a monitor page answer a different question from a nodeos RPC. They can tell you who claims to produce. They do not accept `push_transaction`.

## Two URLs

| URL | What it is |
| --- | --- |
| `https://wax.greymass.com` | A chain origin. Path is `/`. `buildGetInfo` is allowed. |
| `https://example.com/wax/bp.json` | A file. `isProducerWebsite` is true. `buildGetInfo` is refused because the URL has a path. |

Put only chain origins on the chain failover list. Link the website beside the name. Do not fall over onto it when the node 429s.

## What to POST

Unsent:

```http
POST https://wax.greymass.com/v1/chain/get_info
{}

POST https://wax.greymass.com/v1/chain/get_producers
{"json":true,"lower_bound":"","limit":21}
```

`get_producers` limit stops at **50**. One page. Do not walk the whole table on a timer.

## What `get_info` must say before you sign

| Field | This lab |
| --- | --- |
| `chain_id` | Must equal `1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4`. That is the published WAX mainnet id. Re-check it in [the chain API docs](https://docs.wax.io/apis/chain-api.htm) or a wallet you trust before you ship the constant. A string of zeroes is refused. |
| `head_block_producer` | An Antelope name. This is who produced the head, not a health score. |
| `head_block_time` | ISO-8601 UTC. Age against a clock you pass in. |

`STALE_AFTER_SEC` is **180**. That is a teaching cutoff, not a consensus rule. A head 30 seconds old is fresh (`pushOnStaleHead` true). A head 181 seconds old is stale, and this lab says do not push. Try the next chain origin. Do not fan out.

A head timestamp in the future relative to your clock is refused. Your clock or the node is wrong. Do not sign.

## What a health page is for

Guilds publish `bp.json` (organization, nodes, features) and third parties draw uptime charts. Use those to **choose which https origin to put in the list**, then prove the choice with `get_info` on that origin. The chart is not the proof.

Hyperion `/v2/health` belongs on the history list, not here. Light API and Atomic hosts do not speak `get_info`.

## Security

- No private key in `get_info`.
- One `get_info` in flight per click, not one per producer in the table.
- A stale node is skipped. It is not retried in a tight loop.
- Show the chain id you required, so a testnet origin cannot pass as mainnet.

## What this page will not claim

- That `wax.greymass.com` answered today.
- That 180 seconds is the network's rule.
- That the producer named in the head is "healthy" beyond "they produced this block."
