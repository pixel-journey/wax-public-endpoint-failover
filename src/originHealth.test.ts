import { describe, expect, it } from "vitest";
import { rankByHealth, scoreOrigin } from "./originHealth";

const CHAIN =
  "1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4";

describe("originHealth", () => {
  it("marks stale head unpushable and ranks healthy first", () => {
    const now = 1_700_000_180;
    const headIso = new Date((now - 10) * 1000).toISOString().replace(/\.\d{3}Z$/, ".000Z");
    const staleIso = new Date((now - 200) * 1000).toISOString().replace(/\.\d{3}Z$/, ".000Z");

    const good = scoreOrigin({
      origin: "https://good.example",
      nowSec: now,
      info: {
        chainId: CHAIN,
        headBlockTime: headIso,
        headBlockProducer: "producer1",
      },
    });
    expect(good.mayPush).toBe(true);
    expect(good.band).toBe("healthy");

    const stale = scoreOrigin({
      origin: "https://stale.example",
      nowSec: now,
      info: {
        chainId: CHAIN,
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
          chainId: CHAIN,
          headBlockTime: staleIso,
          headBlockProducer: "producer1",
        },
      },
      {
        origin: "https://good.example",
        nowSec: now,
        info: {
          chainId: CHAIN,
          headBlockTime: headIso,
          headBlockProducer: "producer1",
        },
      },
    ]);
    expect(ranked[0].origin).toBe("https://good.example");
    expect(ranked[0].executed).toBe(false);
  });
});
