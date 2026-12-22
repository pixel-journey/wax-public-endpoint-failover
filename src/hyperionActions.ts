/**
 * Unsent Hyperion v2 get_actions query builder.
 * Does not call fetch.
 *
 * Account history without a limit is a public-node load risk.
 * Chain /v1/history/get_actions is often disabled; prefer Hyperion on WAX.
 * Atomic and Alcor hosts do not answer /v2/history/get_actions.
 */

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

export const ACTIONS_LIMIT_MAX = 100;

export type ActionsQuery = {
  account: string;
  limit?: number;
  skip?: number;
  sort?: "asc" | "desc";
  /** Filter to a contract account (Hyperion filter field). */
  filter?: string;
  after?: string;
  before?: string;
};

export type UnsentActions = {
  method: "GET";
  url: string;
  executed: false;
  family: "hyperion";
  why: string;
};

function fail(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

function originOk(origin: string): { ok: false; reason: string } | { ok: true; base: URL } {
  let base: URL;
  try {
    base = new URL(origin);
  } catch {
    return fail("origin must be an https URL");
  }
  if (
    base.protocol !== "https:" ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    base.pathname !== "/"
  ) {
    return fail("origin must be https with no path, query, user, or hash");
  }
  return { ok: true, base };
}

export function actionsWrongFamily(family: "chain" | "hyperion" | "atomic" | "light" | "alcor"): boolean {
  return family !== "hyperion";
}

export function refusesUnboundedActions(query: ActionsQuery): boolean {
  return query.limit === undefined || query.limit > ACTIONS_LIMIT_MAX;
}

export function buildGetActions(
  origin: string,
  query: ActionsQuery
): { ok: false; reason: string } | { ok: true; request: UnsentActions } {
  const base = originOk(origin);
  if (!base.ok) return base;
  if (!NAME.test(query.account)) return fail("account must be an Antelope name");
  if (query.limit === undefined) {
    return fail("limit is required; omitting it risks a large history scan");
  }
  if (!Number.isInteger(query.limit) || query.limit < 1 || query.limit > ACTIONS_LIMIT_MAX) {
    return fail(`limit must be an integer from 1 to ${ACTIONS_LIMIT_MAX}`);
  }
  if (query.skip !== undefined) {
    if (!Number.isInteger(query.skip) || query.skip < 0) {
      return fail("skip must be a non-negative integer when set");
    }
  }
  if (query.filter !== undefined && query.filter !== "") {
    // contract:action or contract only — light shape check
    if (!/^[a-z1-5.]{1,13}(?::[a-z1-5.]{1,13})?$/.test(query.filter)) {
      return fail("filter must look like contract or contract:action");
    }
  }

  const url = new URL("/v2/history/get_actions", base.base);
  url.searchParams.set("account", query.account);
  url.searchParams.set("limit", String(query.limit));
  if (query.skip !== undefined) url.searchParams.set("skip", String(query.skip));
  url.searchParams.set("sort", query.sort ?? "desc");
  if (query.filter) url.searchParams.set("filter", query.filter);
  if (query.after) url.searchParams.set("after", query.after);
  if (query.before) url.searchParams.set("before", query.before);

  return {
    ok: true,
    request: {
      method: "GET",
      url: url.toString(),
      executed: false,
      family: "hyperion",
      why: "One page of account actions on a Hyperion host. limit is required. Prefer filter=contract:action when you only need one kind of action.",
    },
  };
}
