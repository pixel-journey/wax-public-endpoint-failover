import { describe, expect, it } from "vitest";
import {
  BACKOFF_CAP_MS,
  backoffMs,
  covers,
  customOriginFamily,
  keyStaysInWallet,
  picks,
  refusesFanOut,
  sameHostList,
  switchHostInstead,
} from "./options";

describe("which option answers which question", () => {
  it("keeps chain, history, NFTs, markets, and guild health on different choices", () => {
    expect(picks("wax-balance", false)).toBe("public-chain");
    expect(picks("wax-balance", true)).toBe("own-nodeos");
    expect(covers("own-nodeos", "action-history")).toBe(false);
    expect(covers("own-nodeos", "cpu-ram")).toBe(true);
    expect(picks("action-history", true)).toBe("hyperion");
    expect(covers("light-api", "action-history")).toBe(false);
    expect(covers("light-api", "all-token-balances")).toBe(true);
    expect(picks("nft-inventory", false)).toBe("atomic-api");
    expect(picks("nft-sale", false)).toBe("atomic-api");
    expect(covers("atomic-api", "spot-book")).toBe(false);
    expect(picks("spot-book", false)).toBe("alcor-http");
    expect(picks("guild-health", true)).toBe("producer-directory");
    expect(covers("producer-directory", "wax-balance")).toBe(false);
  });

  it("refuses a fan-out and backs off a 429 without retrying a 404 in place", () => {
    expect(refusesFanOut(2)).toBe(true);
    expect(refusesFanOut(1)).toBe(false);
    expect(keyStaysInWallet()).toBe(true);
    expect(sameHostList("chain", "hyperion")).toBe(false);
    expect(sameHostList("atomic", "atomic")).toBe(true);
    expect(customOriginFamily("hyperion")).toBe("hyperion");
    expect(backoffMs(429, 1)).toBe(1000);
    expect(backoffMs(429, 2)).toBe(2000);
    expect(backoffMs(429, 3)).toBe(4000);
    expect(backoffMs(429, 4)).toBe(BACKOFF_CAP_MS);
    expect(backoffMs(429, 9)).toBe(8000);
    expect(backoffMs(503, 1)).toBe(1000);
    expect(backoffMs(200, 3)).toBe(0);
    expect(backoffMs(404, 1)).toBe(0);
    expect(switchHostInstead(404)).toBe(true);
    expect(switchHostInstead(429)).toBe(false);
  });
});
