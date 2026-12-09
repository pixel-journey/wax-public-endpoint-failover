import { describe, expect, it } from "vitest";
import { hasAnyUp, isAllDown } from "./failover";

describe("hasAnyUp", () => {
  it("is the inverse of all-down for a short list", () => {
    const order = ["https://wax.greymass.com", "https://wax.eosrio.io"];
    const none = new Set<string>();
    expect(hasAnyUp(order, none)).toEqual({ ok: true, anyUp: false });
    expect(isAllDown(order, none)).toEqual({ ok: true, allDown: true });
    const one = new Set(["https://wax.greymass.com"]);
    expect(hasAnyUp(order, one)).toEqual({ ok: true, anyUp: true });
    expect(isAllDown(order, one)).toEqual({ ok: true, allDown: false });
  });
});
