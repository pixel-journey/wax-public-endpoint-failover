import { describe, expect, it } from "vitest";
import {
  buildActions,
  buildTransaction,
  historyIsWrongTool,
  nextCursor,
  parseFilter,
  refusesUnboundedAsc,
} from "./hyperion";

const ORIGIN = "https://wax.eosphere.io";

describe("hyperion history queries", () => {
  it("builds a bounded transfer page and refuses the expensive shapes", () => {
    const page = buildActions(ORIGIN, {
      account: "eosio",
      filter: "eosio.token:transfer",
      limit: 20,
      sort: "desc",
    });
    expect(page.ok).toBe(true);
    if (!page.ok) return;
    expect(page.request.executed).toBe(false);
    expect(page.request.url).toBe(
      "https://wax.eosphere.io/v2/history/get_actions?account=eosio&filter=eosio.token%3Atransfer&limit=20&sort=desc"
    );

    expect(parseFilter("eosio.token:*").ok).toBe(true);
    expect(parseFilter("!eosio.token:transfer").ok).toBe(true);
    expect(parseFilter("*").ok).toBe(false);
    expect(buildActions(ORIGIN, { account: "eosio", limit: 101 }).ok).toBe(false);
    expect(buildActions(ORIGIN, { account: "eosio", skip: 1001 }).ok).toBe(false);
    expect(refusesUnboundedAsc({ sort: "asc" })).toBe(true);
    expect(buildActions(ORIGIN, { account: "eosio", sort: "asc" }).ok).toBe(false);
    expect(
      buildActions(ORIGIN, { account: "eosio", sort: "asc", after: "2026-01-01T00:00:00Z" }).ok
    ).toBe(true);
    expect(
      buildActions(ORIGIN, {
        account: "eosio",
        after: "2026-01-02T00:00:00Z",
        before: "2026-01-01T00:00:00Z",
      }).ok
    ).toBe(false);
    expect(buildActions(ORIGIN, { account: "eosio" }).ok).toBe(true);
    const global = buildActions(ORIGIN, { limit: 1 });
    expect(global.ok).toBe(true);
    if (global.ok) expect(global.request.why).toMatch(/global history/);

    expect(historyIsWrongTool("wax-balance")).toBe(true);
    expect(historyIsWrongTool("action-history")).toBe(false);
    expect(buildTransaction(ORIGIN, "ab".repeat(32)).ok).toBe(true);
    expect(buildTransaction(ORIGIN, "abcd").ok).toBe(false);
    expect(nextCursor(0, 20, "2026-01-01T00:00:00Z")).toEqual({ after: "2026-01-01T00:00:00Z" });
    expect(nextCursor(0, 20, null)).toEqual({ skip: 20 });
  });
});
