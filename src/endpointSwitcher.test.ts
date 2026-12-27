import { describe, expect, it } from "vitest";
import {
  activeOrigin,
  addCustomOrigin,
  advanceOnFailure,
  buildFamilyList,
  deserializeList,
  mayShareHosts,
  mustNotFanOut,
  persistenceKey,
  preferFirstUp,
  selectOrigin,
  serializeList,
  waitMsAfterStatus,
} from "./endpointSwitcher";

describe("endpoint switcher", () => {
  it("keeps custom origins inside one family and advances on 404", () => {
    const chain = buildFamilyList({
      family: "chain",
      origins: ["https://wax.greymass.com", "https://wax.eosrio.io"],
    });
    expect(chain.ok).toBe(true);
    if (!chain.ok) return;

    const withCustom = addCustomOrigin({
      list: chain.list,
      typed: "https://my-node.example",
      typedFor: "chain",
    });
    expect(withCustom.ok).toBe(true);
    if (!withCustom.ok) return;
    expect(withCustom.list.origins).toHaveLength(3);

    expect(
      addCustomOrigin({
        list: chain.list,
        typed: "https://my-node.example",
        typedFor: "hyperion",
      }).ok
    ).toBe(false);

    const selected = selectOrigin({
      list: withCustom.list,
      origin: "https://wax.eosrio.io",
    });
    expect(selected.ok).toBe(true);
    if (selected.ok) expect(activeOrigin(selected.list)).toBe("https://wax.eosrio.io");

    const advanced = advanceOnFailure({ list: chain.list, status: 404 });
    expect(advanced.ok).toBe(true);
    if (advanced.ok) {
      expect(advanced.switched).toBe(true);
      expect(activeOrigin(advanced.list)).toBe("https://wax.eosrio.io");
    }

    expect(waitMsAfterStatus(429, 1)).toBe(1000);
    expect(waitMsAfterStatus(429, 2)).toBe(2000);
    expect(mustNotFanOut(2)).toBe(true);
    expect(mayShareHosts("chain", "hyperion")).toBe(false);
    expect(mayShareHosts("chain", "chain")).toBe(true);
    expect(persistenceKey("atomic")).toBe("px-endpoint-list:atomic");

    const json = serializeList(withCustom.list);
    const back = deserializeList(json);
    expect(back.ok).toBe(true);

    const preferred = preferFirstUp(chain.list, new Set(["https://wax.eosrio.io"]));
    expect(preferred.ok).toBe(true);
    if (preferred.ok) expect(activeOrigin(preferred.list)).toBe("https://wax.eosrio.io");
  });
});
