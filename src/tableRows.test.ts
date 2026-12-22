import { describe, expect, it } from "vitest";
import { buildTableRows, nextPageNeedsBound, tableRowsWrongFamily } from "./tableRows";

describe("get_table_rows bounds", () => {
  it("builds a bounded page and refuses silent scans", () => {
    const page = buildTableRows("https://wax.greymass.com", {
      code: "eosio.token",
      scope: "eosio",
      table: "accounts",
      limit: 1,
    });
    expect(page.ok).toBe(true);
    if (page.ok) {
      expect(page.request.executed).toBe(false);
      expect(page.request.url).toBe("https://wax.greymass.com/v1/chain/get_table_rows");
      expect(page.request.body).toEqual({
        json: true,
        code: "eosio.token",
        scope: "eosio",
        table: "accounts",
        limit: 1,
      });
    }

    expect(
      buildTableRows("https://wax.greymass.com", {
        code: "eosio.token",
        scope: "eosio",
        table: "accounts",
      }).ok
    ).toBe(false);

    expect(
      buildTableRows("https://wax.greymass.com", {
        code: "eosio.token",
        scope: "eosio",
        table: "accounts",
        limit: 101,
      }).ok
    ).toBe(false);

    expect(
      buildTableRows("https://wax.greymass.com", {
        code: "eosio.token",
        scope: "eosio",
        table: "accounts",
        limit: 10,
        reverse: true,
      }).ok
    ).toBe(false);

    const reverseBound = buildTableRows("https://wax.greymass.com", {
      code: "eosio.token",
      scope: "eosio",
      table: "accounts",
      limit: 10,
      reverse: true,
      lower_bound: "WAX",
    });
    expect(reverseBound.ok).toBe(true);

    expect(nextPageNeedsBound(true, undefined)).toBe(true);
    expect(nextPageNeedsBound(true, "nextkey")).toBe(false);
    expect(tableRowsWrongFamily("hyperion")).toBe(true);
    expect(tableRowsWrongFamily("chain")).toBe(false);
  });
});
