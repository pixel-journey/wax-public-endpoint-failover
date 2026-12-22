/**
 * Unsent chain reads for "is this node on WAX, and is the head fresh?"
 * Nothing here calls fetch.
 *
 * WAX_MAINNET_CHAIN_ID is the published mainnet id used across WAX docs
 * and wallets. Re-check it before you ship a gate. A mismatch means this
 * origin is not the network you think it is.
 *
 * STALE_AFTER_SEC is a teaching cutoff, not a protocol constant. 180 seconds
 * is long enough that a healthy producer rotation has not gone quiet, and
 * short enough that a stuck node is obvious.
 */

export const WAX_MAINNET_CHAIN_ID =
  "1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4";

export const STALE_AFTER_SEC = 180;
export const PRODUCER_PAGE_MAX = 50;

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

export type UnsentPost = {
  method: "POST";
  url: string;
  body: Record<string, unknown>;
  executed: false;
  family: "chain";
  why: string;
};

export type InfoView = {
  chainId: string;
  headBlockTime: string;
  headBlockProducer: string;
};

function fail(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

function originOk(origin: string): { ok: false; reason: string } | { ok: true; base: URL } {
  let base: URL;
  try {
    base = new URL(origin);
  } catch {
    return fail("origin must be an https URL");
  }
  if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash || base.pathname !== "/") {
    return fail("origin must be https with no path, query, user, or hash");
  }
  return { ok: true, base };
}

/** A path means this URL is a page or a file, not a nodeos origin. */
export function isNotAChainOrigin(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.pathname !== "/" && parsed.pathname !== "";
  } catch {
    return true;
  }
}

/** bp.json and a monitor page are links. They do not accept push_transaction. */
export function isProducerWebsite(url: string): boolean {
  return /bp\.json$/i.test(url) || isNotAChainOrigin(url);
}

export function buildGetInfo(origin: string): { ok: false; reason: string } | { ok: true; request: UnsentPost } {
  const base = originOk(origin);
  if (!base.ok) return base;
  return {
    ok: true,
    request: {
      method: "POST",
      url: new URL("/v1/chain/get_info", base.base).toString(),
      body: {},
      executed: false,
      family: "chain",
      why: "Read chain_id and head_block_time before you trust this origin. Do not send a transaction to a stale or wrong-chain node.",
    },
  };
}

export function buildGetProducers(
  origin: string,
  lowerBound = "",
  limit = 21
): { ok: false; reason: string } | { ok: true; request: UnsentPost } {
  const base = originOk(origin);
  if (!base.ok) return base;
  if (lowerBound !== "" && !NAME.test(lowerBound)) return fail("lower_bound must be empty or an Antelope name");
  if (!Number.isInteger(limit) || limit < 1 || limit > PRODUCER_PAGE_MAX) {
    return fail(`limit must be an integer from 1 to ${PRODUCER_PAGE_MAX}`);
  }
  return {
    ok: true,
    request: {
      method: "POST",
      url: new URL("/v1/chain/get_producers", base.base).toString(),
      body: { json: true, lower_bound: lowerBound, limit },
      executed: false,
      family: "chain",
      why: "One page of the producer table. A website that renders this table is not a failover origin.",
    },
  };
}

function parseIsoSeconds(iso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(iso)) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return Math.floor(ms / 1000);
}

/**
 * nowSec is the caller's clock, in unix seconds. This function does not read the clock.
 */
export function readInfo(
  info: InfoView,
  nowSec: number
): { ok: false; reason: string } | { ok: true; producer: string; headAgeSec: number; stale: boolean } {
  if (info.chainId !== WAX_MAINNET_CHAIN_ID) {
    return fail("chain_id is not the published WAX mainnet id");
  }
  if (!NAME.test(info.headBlockProducer)) return fail("head_block_producer must be an Antelope name");
  const head = parseIsoSeconds(info.headBlockTime);
  if (head === null) return fail("head_block_time must be an ISO-8601 UTC string");
  if (!Number.isInteger(nowSec)) return fail("nowSec must be an integer");
  const headAgeSec = nowSec - head;
  if (headAgeSec < 0) return fail("head_block_time is in the future relative to nowSec");
  return {
    ok: true,
    producer: info.headBlockProducer,
    headAgeSec,
    stale: headAgeSec > STALE_AFTER_SEC,
  };
}

/** A stale head is a reason to try the next chain origin, not to fan out. */
export function pushOnStaleHead(stale: boolean): false | true {
  return stale ? false : true;
}
