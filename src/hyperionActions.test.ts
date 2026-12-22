import { describe, expect, it } from "vitest";
import {
  actionsWrongFamily,
  buildGetActions,
  refusesAccountlessBrowserHistory,
} from "./hyperionActions";

describe("browser hyperion actions", () => {
  it("requires account and hyperion family", () => {
    expect(actionsWrongFamily("chain")).toBe(true);
    expect(refusesAccountlessBrowserHistory({ limit: 20 })).toBe(true);
    expect(buildGetActions("https://wax.eosusa.io", { limit: 20 }).ok).toBe(false);

    const ok = buildGetActions("https://wax.eosusa.io", {
      account: "alice",
      limit: 20,
      filter: "eosio.token:transfer",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.request.executed).toBe(false);
  });
});
