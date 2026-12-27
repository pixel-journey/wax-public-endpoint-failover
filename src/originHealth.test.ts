import { describe, expect, it } from "vitest";
import { rankByHealth, scoreOrigin, WAX_MAINNET_CHAIN_ID } from "./originHealth";

const CHAIN = WAX_MAINNET_CHAIN_ID ??
  "1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4";

describe("originHealth", () => {
  it("marks stale head unpushable and ranks healthy first", () => {
    const now = 1_700_000_180;
    const fresh = scoreOrigin({
      origin: "https://a.example",
      nowSec: now,
      info: {
        chainId: "1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4",
        headBlockTime: "2023-11-14T22:16:10.000Z",
        headBlockProducer: "producer1",
      },
    });
    // head at now-10 if now is 1700000180 -> 2023-11-14T22:16:20
    // Use fixed: head = now - 10
    const headIso = new Date((now - 10) * 1000).toISOString().replace(/\.\d{3}Z$/, ".000Z");
    const good = scoreOrigin({
      origin: "https://good.example",
      nowSec: now,
      info: {
        chainId: "1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4",
        headBlockTime: headIso,
        headBlockProducer: "producer1",
      },
    });
    expect(good.mayPush).toBe(true);
    expect(good.band).toBe("healthy");

    const staleIso = new Date((now - 200) * 1000).toISOString().replace(/\.\d{3}Z$/, ".000Z");
    const stale = scoreOrigin({
      origin: "https://stale.example",
      nowSec: now,
      info: {
        chainId: "1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4",
        headBlockTime: staleIso,
        headBlockProducer: "producer1",
      },
    });
    expect(stale.mayPush).toBe(false);
    expect(stale.score).toBeLessThan(good.score);

    const ranked = rankByHealth([
      {
        origin: "https://stale.example",
        nowSec: now,
        info: {
          chainId: "1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4",
          headBlockTime: staleIso,
          headBlockProducer: "producer1",
        },
      },
      {
        origin: "https://good.example",
        nowSec: now,
        info: {
          chainId: "1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4",
          headBlockTime: headIso,
          headBlockProducer: "producer1",
        },
      },
    ]);
    expect(ranked[0].origin).toBe("https://good.example");
    expect(ranked[0].executed).toBe(false);
  });
});
