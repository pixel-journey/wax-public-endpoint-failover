/**
 * Unsent chain get_table_rows bodies.
 * This file does not call fetch.
 *
 * A missing limit, or a limit above 100, is a silent full-table risk on a
 * public node. reverse:true without a lower_bound walks from the other end
 * with the same load. more:true without a next key is not a second page.
 *
 * Hyperion and Atomic hosts do not answer /v1/chain/get_table_rows.
 */

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

export const LIMIT_MAX = 100;

export type TableQuery = {
  code: string;
  scope: string;
  table: string;
  limit?: number;
  lower_bound?: string;
  upper_bound?: string;
  reverse?: boolean;
  index_position?: number;
  key_type?: string;
};

export type UnsentTable = {
  method: "POST";
  url: string;
  body: Record<string, unknown>;
  executed: false;
  family: "chain";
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

function nameOk(value: string, label: string): { ok: false; reason: string } | { ok: true } {
  if (!NAME.test(value)) return fail(`${label} must be an Antelope name`);
  return { ok: true };
}

/** Hyperion history is not a table read. Atomic is not a table read. */
export function tableRowsWrongFamily(family: "chain" | "hyperion" | "atomic" | "light" | "alcor"): boolean {
  return family !== "chain";
}

/**
 * When more is true, the next page must pass the last row's primary key as lower_bound.
 * Passing more:true with an empty lower_bound is the same first page again, not a walk.
 */
export function nextPageNeedsBound(more: boolean, lowerBound: string | undefined): boolean {
  return more && (lowerBound === undefined || lowerBound === "");
}

export function buildTableRows(
  origin: string,
  query: TableQuery
): { ok: false; reason: string } | { ok: true; request: UnsentTable } {
  const base = originOk(origin);
  if (!base.ok) return base;

  const code = nameOk(query.code, "code");
  if (!code.ok) return code;
  const scope = nameOk(query.scope, "scope");
  if (!scope.ok) return scope;
  const table = nameOk(query.table, "table");
  if (!table.ok) return table;

  if (query.limit === undefined) {
    return fail("limit is required; omitting it risks a large table read on a public node");
  }
  if (!Number.isInteger(query.limit) || query.limit < 1 || query.limit > LIMIT_MAX) {
    return fail(`limit must be an integer from 1 to ${LIMIT_MAX}`);
  }

  if (query.reverse === true && (query.lower_bound === undefined || query.lower_bound === "")) {
    return fail("reverse without lower_bound still walks a large range; set a bound or leave reverse false");
  }

  if (query.index_position !== undefined) {
    if (!Number.isInteger(query.index_position) || query.index_position < 1 || query.index_position > 16) {
      return fail("index_position must be an integer from 1 to 16 when set");
    }
  }

  if (query.key_type !== undefined) {
    const allowed = new Set(["name", "i64", "i128", "i256", "float64", "float128", "sha256", "ripemd160"]);
    if (!allowed.has(query.key_type)) return fail("key_type is not a known table key type");
  }

  const body: Record<string, unknown> = {
    json: true,
    code: query.code,
    scope: query.scope,
    table: query.table,
    limit: query.limit,
  };
  if (query.lower_bound !== undefined && query.lower_bound !== "") body.lower_bound = query.lower_bound;
  if (query.upper_bound !== undefined && query.upper_bound !== "") body.upper_bound = query.upper_bound;
  if (query.reverse === true) body.reverse = true;
  if (query.index_position !== undefined) body.index_position = query.index_position;
  if (query.key_type !== undefined) body.key_type = query.key_type;

  return {
    ok: true,
    request: {
      method: "POST",
      url: new URL("/v1/chain/get_table_rows", base.base).toString(),
      body,
      executed: false,
      family: "chain",
      why: "One page of a contract table. limit is required. A second page needs the last primary key as lower_bound, not more:true alone.",
    },
  };
}
