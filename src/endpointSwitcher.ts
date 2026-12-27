/**
 * Educational endpoint switcher for UIs that must survive public node churn.
 * Does not open sockets. Does not store keys.
 *
 * Rules:
 * - Each API family keeps its own ordered origin list (1–5).
 * - A user-typed custom origin is appended only to the family they edited.
 * - Custom origins never copy onto chain/hyperion/atomic/alcor/light lists of other families.
 * - Prefer https; localhost http is allowed only for local development.
 * - After a 404 or transport failure, move to the next origin in that family only.
 */

import { parseOrigin } from "./origin";
import {
  type Family,
  customOriginFamily,
  sameHostList,
  refusesFanOut,
  backoffMs,
  switchHostInstead,
} from "./options";
import { firstUp, rankOrigins, type RankedOrigin } from "./failover";

export type FamilyList = {
  family: Family;
  origins: string[];
  /** Index the UI currently points at (0-based). */
  activeIndex: number;
};

export type SwitcherState = {
  lists: FamilyList[];
};

const MAX = 5;

function normalizeList(family: Family, raw: readonly string[]): { ok: false; reason: string } | { ok: true; origins: string[] } {
  if (raw.length < 1 || raw.length > MAX) {
    return { ok: false, reason: `${family} list must have 1 to ${MAX} origins` };
  }
  const seen = new Set<string>();
  const origins: string[] = [];
  for (const item of raw) {
    const parsed = parseOrigin(item);
    if (!parsed.ok) return parsed;
    if (seen.has(parsed.origin)) return { ok: false, reason: "origins must be unique within a family" };
    seen.add(parsed.origin);
    origins.push(parsed.origin);
  }
  return { ok: true, origins };
}

export function buildFamilyList(input: {
  family: Family;
  origins: readonly string[];
  activeIndex?: number;
}): { ok: false; reason: string } | { ok: true; list: FamilyList } {
  const norm = normalizeList(input.family, input.origins);
  if (!norm.ok) return norm;
  const activeIndex = input.activeIndex ?? 0;
  if (!Number.isInteger(activeIndex) || activeIndex < 0 || activeIndex >= norm.origins.length) {
    return { ok: false, reason: "activeIndex must point at an origin in this family list" };
  }
  return {
    ok: true,
    list: { family: input.family, origins: norm.origins, activeIndex },
  };
}

/**
 * Append a user-typed origin to one family only.
 * Refuses if the list would exceed 5 or the origin is already present.
 */
export function addCustomOrigin(input: {
  list: FamilyList;
  typed: string;
  /** Family the text field was labelled for — must match list.family. */
  typedFor: Family;
}): { ok: false; reason: string } | { ok: true; list: FamilyList } {
  if (input.typedFor !== input.list.family) {
    return { ok: false, reason: "custom origin family label must match the list being edited" };
  }
  if (customOriginFamily(input.typedFor) !== input.list.family) {
    return { ok: false, reason: "custom origin cannot cross families" };
  }
  if (input.list.origins.length >= MAX) {
    return { ok: false, reason: `at most ${MAX} origins per family` };
  }
  const parsed = parseOrigin(input.typed);
  if (!parsed.ok) return parsed;
  if (input.list.origins.includes(parsed.origin)) {
    return { ok: false, reason: "origin already in this family list" };
  }
  return {
    ok: true,
    list: {
      family: input.list.family,
      origins: [...input.list.origins, parsed.origin],
      activeIndex: input.list.activeIndex,
    },
  };
}

/** User picks an origin in the same family (dropdown / radio). */
export function selectOrigin(input: {
  list: FamilyList;
  origin: string;
}): { ok: false; reason: string } | { ok: true; list: FamilyList } {
  const parsed = parseOrigin(input.origin);
  if (!parsed.ok) return parsed;
  const idx = input.list.origins.indexOf(parsed.origin);
  if (idx < 0) return { ok: false, reason: "origin is not in this family list" };
  return {
    ok: true,
    list: { ...input.list, activeIndex: idx },
  };
}

/** After 404 / transport failure, advance within the same family only. */
export function advanceOnFailure(input: {
  list: FamilyList;
  status: number;
}): { ok: false; reason: string } | { ok: true; list: FamilyList; switched: boolean } {
  if (!switchHostInstead(input.status) && !(input.status >= 500 && input.status <= 599)) {
    // 429 stays on same host with backoff — caller uses backoffMs
    return { ok: true, list: input.list, switched: false };
  }
  if (input.list.activeIndex + 1 >= input.list.origins.length) {
    return { ok: false, reason: "no further origins in this family list" };
  }
  return {
    ok: true,
    switched: true,
    list: { ...input.list, activeIndex: input.list.activeIndex + 1 },
  };
}

export function activeOrigin(list: FamilyList): string {
  return list.origins[list.activeIndex]!;
}

/** Rank against a caller-supplied up-set for the switcher UI badges. */
export function rankFamily(
  list: FamilyList,
  up: ReadonlySet<string>
): { ok: false; reason: string } | { ok: true; ranked: RankedOrigin[]; firstUp: string | null } {
  const row = rankOrigins(list.origins, up);
  if (!row.ok) return row;
  return { ok: true, ranked: row.ranked, firstUp: row.firstUp };
}

/** Prefer first healthy origin when the UI boots (still one family). */
export function preferFirstUp(list: FamilyList, up: ReadonlySet<string>): { ok: false; reason: string } | { ok: true; list: FamilyList } {
  const row = firstUp(list.origins, up);
  if (!row.ok) return row;
  const idx = list.origins.indexOf(row.origin);
  return { ok: true, list: { ...list, activeIndex: idx } };
}

/** Two jobs may share a host list only when families match. */
export function mayShareHosts(a: Family, b: Family): boolean {
  return sameHostList(a, b);
}

export function mustNotFanOut(inFlight: number): boolean {
  return refusesFanOut(inFlight);
}

export function waitMsAfterStatus(status: number, attempt: number): number {
  return backoffMs(status, attempt);
}

/** localStorage key suggestion — host may namespace; never store keys or private endpoints with credentials. */
export function persistenceKey(family: Family): string {
  return `px-endpoint-list:${family}`;
}

/** Serialized form safe for localStorage (origins only; no secrets). */
export function serializeList(list: FamilyList): string {
  return JSON.stringify({
    family: list.family,
    origins: list.origins,
    activeIndex: list.activeIndex,
  });
}

export function deserializeList(
  raw: string
): { ok: false; reason: string } | { ok: true; list: FamilyList } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "invalid JSON" };
  }
  if (!data || typeof data !== "object") return { ok: false, reason: "invalid payload" };
  const obj = data as Record<string, unknown>;
  if (typeof obj.family !== "string") return { ok: false, reason: "missing family" };
  if (!Array.isArray(obj.origins)) return { ok: false, reason: "missing origins" };
  const family = obj.family as Family;
  const origins = obj.origins.map(String);
  const activeIndex = typeof obj.activeIndex === "number" ? obj.activeIndex : 0;
  return buildFamilyList({ family, origins, activeIndex });
}
