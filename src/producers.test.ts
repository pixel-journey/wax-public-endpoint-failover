import { describe, expect, it } from "vitest";
import {
  STALE_AFTER_SEC,
  WAX_MAINNET_CHAIN_ID,
  buildGetInfo,
  buildGetProducers,
  isProducerWebsite,
  pushOnStaleHead,
  readInfo,
} from "./producers";

describe("producer health reads", () => {
  it("builds get_info and refuses a stale or wrong chain", () => {
    const info = buildGetInfo("https://wax.greymass.com");
    expect(info.ok).toBe(true);
    if (info.ok) {
      expect(info.request.executed).toBe(false);
      expect(info.request.url).toBe("https://wax.greymass.com/v1/chain/get_info");
    }

    const page = buildGetProducers("https://wax.greymass.com", "", 21);
    expect(page.ok).toBe(true);
    if (page.ok) {
      expect(page.request.body).toEqual({ json: true, lower_bound: "", limit: 21 });
    }
    expect(buildGetProducers("https://wax.greymass.com", "", 51).ok).toBe(false);

    const fresh = readInfo(
      {
        chainId: WAX_MAINNET_CHAIN_ID,
        headBlockTime: "2026-12-22T18:00:00.000Z",
        headBlockProducer: "eosio",
      },
      Date.parse("2026-12-22T18:00:30.000Z") / 1000
    );
    expect(fresh.ok).toBe(true);
    if (fresh.ok) {
      expect(fresh.headAgeSec).toBe(30);
      expect(fresh.stale).toBe(false);
      expect(pushOnStaleHead(fresh.stale)).toBe(true);
    }

    const stale = readInfo(
      {
        chainId: WAX_MAINNET_CHAIN_ID,
        headBlockTime: "2026-12-22T18:00:00.000Z",
        headBlockProducer: "eosio",
      },
      Date.parse("2026-12-22T18:00:00.000Z") / 1000 + STALE_AFTER_SEC + 1
    );
    expect(stale.ok).toBe(true);
    if (stale.ok) {
      expect(stale.stale).toBe(true);
      expect(pushOnStaleHead(stale.stale)).toBe(false);
    }

    expect(
      readInfo(
        {
          chainId: "0".repeat(64),
          headBlockTime: "2026-12-22T18:00:00.000Z",
          headBlockProducer: "eosio",
        },
        1_766_428_800
      ).ok
    ).toBe(false);

    expect(isProducerWebsite("https://example.com/wax/bp.json")).toBe(true);
    expect(isProducerWebsite("https://wax.greymass.com")).toBe(false);
    expect(buildGetInfo("https://example.com/wax/bp.json").ok).toBe(false);
  });
});
