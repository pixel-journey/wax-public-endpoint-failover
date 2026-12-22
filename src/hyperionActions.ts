/**
 * Browser-safe Hyperion get_actions: account is required.
 * Full filter / bound rules live in hyperion.ts (buildActions).
 * Global history without an account is refused here for UI callers.
 */

import {
  buildActions,
  HISTORY_LIMIT_MAX,
  historyIsWrongTool,
  refusesUnboundedAsc,
  type HistoryQuery,
  type UnsentHistory,
} from "./hyperion";

export { HISTORY_LIMIT_MAX, historyIsWrongTool, refusesUnboundedAsc };
export type { HistoryQuery, UnsentHistory };

export function actionsWrongFamily(family: "chain" | "hyperion" | "atomic" | "light" | "alcor"): boolean {
  return family !== "hyperion";
}

/** UI must always scope history to an account. */
export function refusesAccountlessBrowserHistory(query: HistoryQuery): boolean {
  return !query.account;
}

export function buildGetActions(
  origin: string,
  query: HistoryQuery
): { ok: false; reason: string } | { ok: true; request: UnsentHistory } {
  if (!query.account) {
    return { ok: false, reason: "browser history requires account; global get_actions is not a UI default" };
  }
  return buildActions(origin, query);
}
