import { describe, expect, it } from "vitest";
import { scoreOrigin } from "./originHealth";

const CHAIN = "1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4";
const NOW = 1_700_000_180;

function probe(last429AtSec: number) {
  const headIso = new Date((NOW - 10) * 1000).toISOString().replace(/\.\d{3}Z$/, ".000Z");
  return scoreOrigin({
    origin: "https://good.example",
    nowSec: NOW,
    last429AtSec,
    info: {
      chainId: CHAIN,
      headBlockTime: headIso,
      headBlockProducer: "producer1",
    },
  });
}

describe("a 429 cooldown lasts 8 seconds", () => {
  it("still charges at 7 seconds and stops at 8", () => {
    const seven = probe(NOW - 7);
    const eight = probe(NOW - 8);
    expect(seven.score).toBe(75);
    expect(seven.reasons.join(" ")).toContain("1s remaining");
    expect(eight.score).toBe(100);
    expect(eight.reasons).toEqual(["ok"]);
    expect(seven.executed).toBe(false);
    expect(eight.executed).toBe(false);
  });
});
