import { describe, expect, it } from "vitest";
import {
  buildRegProxy,
  regProxyIsNotVoteproducer,
  votersStillCallVoteproducer,
} from "./regProxy";

describe("regproxy", () => {
  it("builds isproxy true/false and is not a vote", () => {
    const on = buildRegProxy({ proxy: "alice", isproxy: true });
    expect(on.ok).toBe(true);
    if (on.ok) {
      expect(on.action.name).toBe("regproxy");
      expect(on.action.data.isproxy).toBe(true);
    }
    const off = buildRegProxy({ proxy: "alice", isproxy: false });
    expect(off.ok).toBe(true);
    expect(regProxyIsNotVoteproducer()).toBe(true);
    expect(votersStillCallVoteproducer()).toBe(true);
  });
});
