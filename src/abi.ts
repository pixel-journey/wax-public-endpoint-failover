/**
 * Unsent chain get_abi and a pure cache policy.
 * ABI is a chain/nodeos concern. Hyperion does not answer /v1/chain/get_abi.
 * This file does not open a socket and does not pack transactions.
 *
 * Stale ABI after a contract deploy is a real production footgun.
 * Teaching max age: 3600 seconds unless the UI force-refreshes.
 */

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

export const ABI_CACHE_MAX_AGE_SEC = 3600;

export type AbiFamily = "chain" | "hyperion" | "atomic" | "alcor" | "light";

export type UnsentAbi = {
  method: "POST";
  url: string;
  body: { account_name: string };
  executed: false;
  family: "chain";
  doc: "https://developers.eos.io/manuals/eos/latest/nodeos/plugins/chain_api_plugin/api-reference/index#operation/get_abi";
  why: string;
};

function fail(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

/** Hyperion, Atomic, Alcor, Light cannot supply a packable ABI. */
export function refusesWrongFamily(family: AbiFamily): boolean {
  return family !== "chain";
}

export function buildGetAbi(
  origin: string,
  accountName: string
): { ok: false; reason: string } | { ok: true; request: UnsentAbi } {
  let base: URL;
  try {
    base = new URL(origin);
  } catch {
    return fail("origin must be an https URL");
  }
  if (base.protocol !== "https:" || base.pathname !== "/") {
    return fail("origin must be https with no path");
  }
  if (!NAME.test(accountName)) return fail("account_name must be an Antelope name");

  return {
    ok: true,
    request: {
      method: "POST",
      url: new URL("/v1/chain/get_abi", base).toString(),
      body: { account_name: accountName },
      executed: false,
      family: "chain",
      doc: "https://developers.eos.io/manuals/eos/latest/nodeos/plugins/chain_api_plugin/api-reference/index#operation/get_abi",
      why: "ABI for packing. Refresh after setcode/setabi. Not a Hyperion path.",
    },
  };
}

export type CachedAbi = {
  accountName: string;
  /** sha256 of abi json or empty if unknown */
  abiHash: string;
  fetchedAtSec: number;
};

export function abiIsStale(entry: CachedAbi, nowSec: number, maxAgeSec = ABI_CACHE_MAX_AGE_SEC): boolean {
  if (!Number.isInteger(nowSec) || !Number.isInteger(entry.fetchedAtSec)) return true;
  if (nowSec < entry.fetchedAtSec) return true;
  return nowSec - entry.fetchedAtSec > maxAgeSec;
}

/** Cache key is account + hash so a deploy invalidates the old entry. */
export function cacheKey(accountName: string, abiHash: string): string {
  return `${accountName}:${abiHash}`;
}

/** Force refresh after you know setabi ran, even if age is under the max. */
export function shouldForceRefresh(deployObserved: boolean, stale: boolean): boolean {
  return deployObserved || stale;
}
