import { describe, expect, it } from "vitest";
import {
  actionsWrongFamily,
  buildGetActions,
  refusesUnboundedActions,
} from "./hyperionActions";

describe("hyperion get_actions", () => {
  it("requires limit and hyperion family", () => {
    expect(actionsWrongFamily("chain")).toBe(true);
    expect(actionsWrongFamily("hyperion")).toBe(false);
    expect(refusesUnboundedActions({ account: "alice" })).toBe(true);

    const ok = buildGetActions("https://wax.eosusa.io", {
      account: "alice",
      limit: 20,
      filter: "eosio.token:transfer",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.request.executed).toBe(false);
      expect(ok.request.family).toBe("hyperion");
    }

    expect(buildGetActions("https://wax.eosusa.io", { account: "alice" }).ok).toBe(false);
    expect(
      buildGetActions("https://wax.eosusa.io", { account: "alice", limit: 101 }).ok
    ).toBe(false);
  });
});
