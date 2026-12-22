import { describe, expect, it } from "vitest";
import { buildVoteProducer, uiToggleIsNotVote } from "./voteProducer";

describe("voteproducer", () => {
  it("accepts proxy or direct list, not both", () => {
    const direct = buildVoteProducer({
      voter: "alice",
      proxy: "",
      producers: ["bpb", "bpa"],
    });
    expect(direct.ok).toBe(true);
    if (direct.ok) {
      expect(direct.mode).toBe("direct");
      expect(direct.action.data.producers).toEqual(["bpa", "bpb"]);
    }

    const proxy = buildVoteProducer({ voter: "alice", proxy: "proxyacc", producers: [] });
    expect(proxy.ok).toBe(true);
    if (proxy.ok) expect(proxy.mode).toBe("proxy");

    expect(
      buildVoteProducer({ voter: "alice", proxy: "proxyacc", producers: ["bpa"] }).ok
    ).toBe(false);

    expect(uiToggleIsNotVote()).toBe(true);
  });
});
