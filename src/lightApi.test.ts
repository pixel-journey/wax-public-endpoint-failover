import { describe, expect, it } from "vitest";
import {
  buildAccountRequest,
  buildBalancesRequest,
  buildStatusRequest,
  buildTokenBalanceRequest,
  keyStaysOutOfLightApi,
  lightIsNotHistory,
  refuseKeyLookupPath,
} from "./lightApi";

describe("lightApi", () => {
  it("builds balances and refuses key path", () => {
    const bal = buildBalancesRequest({
      origin: "https://lightapi.eosamsterdam.net",
      account: "alice",
    });
    expect(bal.ok).toBe(true);
    if (bal.ok) {
      expect(bal.request.executed).toBe(false);
      expect(bal.request.family).toBe("light");
      expect(bal.request.url).toBe(
        "https://lightapi.eosamsterdam.net/api/balances/alice"
      );
    }

    const token = buildTokenBalanceRequest({
      origin: "https://lightapi.eosamsterdam.net",
      account: "alice",
      contract: "eosio.token",
      symbol: "wax",
    });
    expect(token.ok).toBe(true);
    if (token.ok) {
      expect(token.request.url).toContain("/api/tokenbalance/alice/eosio.token/WAX");
    }

    expect(
      buildBalancesRequest({ origin: "https://lightapi.eosamsterdam.net", account: "BAD" }).ok
    ).toBe(false);

    expect(refuseKeyLookupPath("/api/key/PUB_K1_xxx").reason).toMatch(/refused/);
    expect(buildAccountRequest({
      origin: "https://lightapi.eosamsterdam.net",
      account: "alice",
    }).ok).toBe(true);
    expect(buildStatusRequest({ origin: "https://lightapi.eosamsterdam.net" }).ok).toBe(true);
    expect(keyStaysOutOfLightApi()).toBe(true);
    expect(lightIsNotHistory()).toBe(true);
  });
});
