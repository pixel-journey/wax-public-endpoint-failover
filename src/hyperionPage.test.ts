import { describe, expect, it } from "vitest";
import {
  advancePage,
  buildPageRequest,
  initialPage,
  prefersSkip,
  refusesSkipBeyondCap,
  toQuery,
} from "./hyperionPage";

describe("hyperionPage", () => {
  it("pages with before timestamp and refuses runaway skip", () => {
    const start = initialPage({
      account: "alice",
      filter: "eosio.token:transfer",
      limit: 20,
    });
    expect(start.ok).toBe(true);
    if (!start.ok) return;

    const next = advancePage(
      start.state,
      { timestamp: "2026-01-15T12:00:00.000Z", globalSequence: "9000" },
      20
    );
    expect(next.ok).toBe(true);
    if (next.ok) {
      expect(next.done).toBe(false);
      const q = toQuery(next.state as typeof next.state & { boundBefore?: string });
      expect(q.account).toBe("alice");
      expect(q.limit).toBe(20);
      // either before time or global_sequence bound
      expect(Boolean(q.before || q.global_sequence)).toBe(true);
      expect(prefersSkip(next.state)).toBe(false);
    }

    const short = advancePage(start.state, null, 3);
    expect(short.ok).toBe(true);
    if (short.ok) expect(short.done).toBe(true);

    expect(refusesSkipBeyondCap(1001)).toBe(true);
    expect(refusesSkipBeyondCap(0)).toBe(false);

    const req = buildPageRequest("https://wax.example.com", start.state);
    expect(req.ok).toBe(true);
    if (req.ok) expect(req.request.executed).toBe(false);
  });
});
