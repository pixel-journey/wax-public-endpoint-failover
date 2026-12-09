import { describe, expect, it } from "vitest";
import { firstUp, isAllDown, rankOrigins } from "./failover";

const order = ["https://wax.greymass.com", "https://wax.eosusa.io"];

describe("isAllDown", () => {
  it("is true when no origin is marked up", () => {
    expect(isAllDown(order, new Set())).toEqual({ ok: true, allDown: true });
    expect(firstUp(order, new Set()).ok).toBe(false);
    const ranked = rankOrigins(order, new Set(["https://wax.greymass.com"]));
    expect(ranked.ok).toBe(true);
    if (!ranked.ok) return;
    expect(ranked.upCount).toBe(1);
    expect(isAllDown(order, new Set(["https://wax.greymass.com"])).ok).toBe(true);
    const row = isAllDown(order, new Set(["https://wax.greymass.com"]));
    if (!row.ok) return;
    expect(row.allDown).toBe(false);
  });
});
