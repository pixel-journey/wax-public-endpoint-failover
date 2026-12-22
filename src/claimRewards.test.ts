import { describe, expect, it } from "vitest";
import {
  badgeIsNotBalance,
  buildClaimRewards,
  refusesClientInventedAmount,
} from "./claimRewards";

describe("claimrewards", () => {
  it("builds owner-only action", () => {
    const ok = buildClaimRewards({ owner: "alice" });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.action.name).toBe("claimrewards");
      expect(ok.action.data).toEqual({ owner: "alice" });
    }
    expect(buildClaimRewards({ owner: "BAD" }).ok).toBe(false);
    expect(refusesClientInventedAmount()).toBe(true);
    expect(badgeIsNotBalance()).toBe(true);
  });
});
