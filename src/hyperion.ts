/**
 * Unsent Hyperion v2 history queries.
 * Parameter names match https://hyperion.docs.eosrio.io/api/v2/
 * This file does not open a socket.
 *
 * Hyperion rejects unbounded sort=asc (HTTP 400) unless the query has
 * after, before, block_num, or global_sequence. This lab refuses that
 * shape before a request exists. The docs do not publish one max `limit`.
 * This lab caps limit at 100 and skip at 1000 so a page cannot walk an indexer.
 */

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const RANGE = /^(\d+)-(\d+)$/;
const TX = /^[0-9a-fA-F]{64}$/;

export const HISTORY_LIMIT_MAX = 100;
export const HISTORY_SKIP_MAX = 1000;
export const HISTORY_FILTER_MAX = 5;

export type FilterPart = {
  exclude: boolean;
  contract: string;
  action: string;
};

export type HistoryQuery = {
  account?: string;
  filter?: string;
  skip?: number;
  limit?: number;
  sort?: "asc" | "desc" | "1" | "-1";
  after?: string;
  before?: string;
  block_num?: string;
  global_sequence?: string;
};

export type UnsentHistory = {
  method: "GET";
  url: string;
  executed: false;
  family: "hyperion";
  doc: "https://hyperion.docs.eosrio.io/api/v2/";
  why: string;
};

function fail(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

export function parseFilter(input: string): { ok: true; parts: FilterPart[] } | { ok: false; reason: string } {
  const raw = input.trim();
  if (!raw) return fail("filter must name at least one contract:action");
  const chunks = raw.split(",").map((part) => part.trim());
  if (chunks.length > HISTORY_FILTER_MAX) return fail("at most 5 filter parts");
  const parts: FilterPart[] = [];
  for (const chunk of chunks) {
    if (!chunk) return fail("filter has an empty part");
    const exclude = chunk.startsWith("!");
    const body = exclude ? chunk.slice(1) : chunk;
    if (body === "*" || body === "*:*") return fail("a filter of * is a full scan");
    const bits = body.split(":");
    if (bits.length !== 2) return fail("filter part must look like contract:action");
    const [contract, action] = bits;
    if (!contract || !action) return fail("filter part must look like contract:action");
    if (contract !== "*" && !NAME.test(contract)) return fail(`contract is not an Antelope name: ${contract}`);
    if (action !== "*" && !NAME.test(action)) return fail(`action is not an Antelope name: ${action}`);
    parts.push({ exclude, contract, action });
  }
  return { ok: true, parts };
}

function rangeOk(value: string, label: string): { ok: false; reason: string } | { ok: true } {
  const match = RANGE.exec(value);
  if (!match) return fail(`${label} must look like from-to`);
  if (BigInt(match[1]) > BigInt(match[2])) return fail(`${label} start is after its end`);
  return { ok: true };
}

export function isBounded(query: HistoryQuery): boolean {
  return Boolean(query.after || query.before || query.block_num || query.global_sequence);
}

/** Ascending history without a bound is the query Hyperion answers with HTTP 400. */
export function refusesUnboundedAsc(query: HistoryQuery): boolean {
  const sort = query.sort ?? "desc";
  const ascending = sort === "asc" || sort === "1";
  return ascending && !isBounded(query);
}

/** A balance, a table, or an NFT inventory is not a history call. */
export function historyIsWrongTool(need: "wax-balance" | "cpu-ram" | "nft-inventory" | "spot-book" | "action-history"): boolean {
  return need !== "action-history";
}

export function buildActions(
  origin: string,
  query: HistoryQuery
): { ok: false; reason: string } | { ok: true; request: UnsentHistory } {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return fail("origin must be an https URL");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    return fail("origin must be https with no path, query, user, or hash");
  }
  if (query.account !== undefined && !NAME.test(query.account)) return fail("account must be an Antelope name");
  if (query.filter !== undefined) {
    const parsed = parseFilter(query.filter);
    if (!parsed.ok) return parsed;
  }
  const limit = query.limit ?? 20;
  if (!Number.isInteger(limit) || limit < 1 || limit > HISTORY_LIMIT_MAX) {
    return fail("limit must be an integer from 1 to 100");
  }
  const skip = query.skip ?? 0;
  if (!Number.isInteger(skip) || skip < 0 || skip > HISTORY_SKIP_MAX) {
    return fail("skip must be an integer from 0 to 1000; prefer after= over a deep skip");
  }
  const sort = query.sort ?? "desc";
  if (sort !== "asc" && sort !== "desc" && sort !== "1" && sort !== "-1") {
    return fail("sort must be asc, desc, 1, or -1");
  }
  if (refusesUnboundedAsc({ ...query, sort })) {
    return fail("ascending history must be bounded by after, before, block_num, or global_sequence");
  }
  if (query.after !== undefined && !ISO.test(query.after)) return fail("after must be UTC ISO-8601");
  if (query.before !== undefined && !ISO.test(query.before)) return fail("before must be UTC ISO-8601");
  if (query.after && query.before && query.after >= query.before) return fail("after must be earlier than before");
  if (query.block_num !== undefined) {
    const row = rangeOk(query.block_num, "block_num");
    if (!row.ok) return row;
  }
  if (query.global_sequence !== undefined) {
    const row = rangeOk(query.global_sequence, "global_sequence");
    if (!row.ok) return row;
  }

  const built = new URL("/v2/history/get_actions", url);
  if (query.account) built.searchParams.set("account", query.account);
  if (query.filter) built.searchParams.set("filter", query.filter);
  built.searchParams.set("limit", String(limit));
  if (skip > 0) built.searchParams.set("skip", String(skip));
  built.searchParams.set("sort", sort);
  if (query.after) built.searchParams.set("after", query.after);
  if (query.before) built.searchParams.set("before", query.before);
  if (query.block_num) built.searchParams.set("block_num", query.block_num);
  if (query.global_sequence) built.searchParams.set("global_sequence", query.global_sequence);

  const globalScan = !query.account;
  return {
    ok: true,
    request: {
      method: "GET",
      url: built.toString(),
      executed: false,
      family: "hyperion",
      doc: "https://hyperion.docs.eosrio.io/api/v2/",
      why: globalScan
        ? "No account was set. That is global history. Do not run it from a browser."
        : "Account history on a Hyperion host. A chain RPC that answered get_info may 404 this path.",
    },
  };
}

/** One transaction by id. Not a search. */
export function buildTransaction(
  origin: string,
  id: string
): { ok: false; reason: string } | { ok: true; request: UnsentHistory } {
  if (!TX.test(id)) return fail("transaction id must be 64 hex characters");
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return fail("origin must be an https URL");
  }
  if (url.protocol !== "https:" || url.pathname !== "/") return fail("origin must be https with no path");
  const built = new URL("/v2/history/get_transaction", url);
  built.searchParams.set("id", id.toLowerCase());
  return {
    ok: true,
    request: {
      method: "GET",
      url: built.toString(),
      executed: false,
      family: "hyperion",
      doc: "https://hyperion.docs.eosrio.io/api/v2/",
      why: "One known transaction. This is not how you list an account.",
    },
  };
}

/**
 * The next page should move `after` to the last timestamp you already showed.
 * skip + limit is the expensive alternative and is only suggested when you have no timestamp.
 */
export function nextCursor(skip: number, limit: number, lastTimestamp: string | null): { after: string } | { skip: number } {
  if (lastTimestamp && ISO.test(lastTimestamp)) return { after: lastTimestamp };
  return { skip: skip + limit };
}
