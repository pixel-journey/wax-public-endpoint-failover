import { describe, expect, it } from "vitest";
import { isPublicHttps, parseOrigin } from "./origin";

describe("parseOrigin", () => {
  it("accepts https and rejects public http", () => {
    expect(parseOrigin("https://wax.greymass.com")).toEqual({
      ok: true,
      origin: "https://wax.greymass.com",
    });
    expect(isPublicHttps("https://wax.greymass.com")).toBe(true);
    expect(parseOrigin("http://wax.greymass.com").ok).toBe(false);
    expect(isPublicHttps("http://wax.greymass.com")).toBe(false);
    expect(isPublicHttps("http://localhost:8888")).toBe(false);
  });
});
