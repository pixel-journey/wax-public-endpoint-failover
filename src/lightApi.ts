/**
 * Educational Light API (eosio_light_api) request shapes.
 * Does not open a socket. Does not take a private key.
 *
 * Use /api/balances/{account} for a multi-token snapshot.
 * Never call /api/key — that path is for key→account lookups and is the wrong
 * surface for a wallet UI (and encourages pasting sensitive material).
 */

import { parseOrigin } from "./origin";

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

export type LightRequest = {
  method: "GET";
  url: string;
  family: "light";
  executed: false;
};

function fail(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

function baseOrigin(origin: string): { ok: false; reason: string } | { ok: true; origin: string } {
  return parseOrigin(origin);
}

/** Multi-token balances for one account. */
export function buildBalancesRequest(input: {
  origin: string;
  account: string;
}): { ok: false; reason: string } | { ok: true; request: LightRequest } {
  if (!NAME.test(input.account)) return fail("account must be an Antelope name");
  const base = baseOrigin(input.origin);
  if (!base.ok) return base;
  return {
    ok: true,
    request: {
      method: "GET",
      url: `${base.origin}/api/balances/${input.account}`,
      family: "light",
      executed: false,
    },
  };
}

/** Single-token balance helper when the host already knows the contract + symbol. */
export function buildTokenBalanceRequest(input: {
  origin: string;
  account: string;
  contract: string;
  symbol: string;
}): { ok: false; reason: string } | { ok: true; request: LightRequest } {
  if (!NAME.test(input.account) || !NAME.test(input.contract)) {
    return fail("account and contract must be Antelope names");
  }
  const sym = input.symbol.trim().toUpperCase();
  if (!/^[A-Z]{1,7}$/.test(sym)) return fail("symbol must be 1–7 uppercase A–Z");
  const base = baseOrigin(input.origin);
  if (!base.ok) return base;
  return {
    ok: true,
    request: {
      method: "GET",
      url: `${base.origin}/api/tokenbalance/${input.account}/${input.contract}/${sym}`,
      family: "light",
      executed: false,
    },
  };
}

/** Account overview (network-specific fields). */
export function buildAccountRequest(input: {
  origin: string;
  account: string;
}): { ok: false; reason: string } | { ok: true; request: LightRequest } {
  if (!NAME.test(input.account)) return fail("account must be an Antelope name");
  const base = baseOrigin(input.origin);
  if (!base.ok) return base;
  return {
    ok: true,
    request: {
      method: "GET",
      url: `${base.origin}/api/account/${input.account}`,
      family: "light",
      executed: false,
    },
  };
}

/** Operator health — not a chain get_info. */
export function buildStatusRequest(input: {
  origin: string;
}): { ok: false; reason: string } | { ok: true; request: LightRequest } {
  const base = baseOrigin(input.origin);
  if (!base.ok) return base;
  return {
    ok: true,
    request: {
      method: "GET",
      url: `${base.origin}/api/status`,
      family: "light",
      executed: false,
    },
  };
}

/**
 * Explicit refuse for the key-lookup path. A UI that asks the user to paste a
 * public or private key into a balance form is the wrong product.
 */
export function refuseKeyLookupPath(path: string): { ok: false; reason: string } {
  const p = path.toLowerCase();
  if (p.includes("/api/key") || p.includes("/api/key/")) {
    return {
      ok: false,
      reason: "Light API /api/key is refused in this lab — use account name, not key material",
    };
  }
  return { ok: false, reason: "path is not a supported Light API balance route" };
}

export function keyStaysOutOfLightApi(): true {
  return true;
}

/** Light API is not Hyperion and not chain get_currency_balance. */
export function lightIsNotHistory(): true {
  return true;
}
