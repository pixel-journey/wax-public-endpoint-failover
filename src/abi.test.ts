import { describe, expect, it } from "vitest";
import {
  ABI_CACHE_MAX_AGE_SEC,
  abiIsStale,
  buildGetAbi,
  cacheKey,
  refusesWrongFamily,
  shouldForceRefresh,
} from "./abi";

describe("get_abi", () => {
  it("builds chain get_abi and refuses other families", () => {
    expect(refusesWrongFamily("hyperion")).toBe(true);
    expect(refusesWrongFamily("chain")).toBe(false);

    const ok = buildGetAbi("https://wax.greymass.com", "eosio.token");
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.request.executed).toBe(false);
      expect(ok.request.family).toBe("chain");
      expect(ok.request.body).toEqual({ account_name: "eosio.token" });
      expect(ok.request.url).toContain("/v1/chain/get_abi");
    }

    expect(buildGetAbi("https://wax.greymass.com", "Bad")).toMatchObject({ ok: false });

    const entry = { accountName: "eosio.token", abiHash: "abc", fetchedAtSec: 1000 };
    expect(abiIsStale(entry, 1000 + ABI_CACHE_MAX_AGE_SEC + 1)).toBe(true);
    expect(abiIsStale(entry, 1500)).toBe(false);
    expect(shouldForceRefresh(true, false)).toBe(true);
    expect(cacheKey("eosio.token", "abc")).toBe("eosio.token:abc");
  });
});
