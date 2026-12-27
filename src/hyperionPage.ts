/**
 * Educational pagination state for Hyperion get_actions.
 * Prefer timestamp `after` or global_sequence bounds over walking skip.
 * Does not open a socket.
 */

import {
  buildActions,
  HISTORY_LIMIT_MAX,
  HISTORY_SKIP_MAX,
  nextCursor,
  type HistoryQuery,
  type UnsentHistory,
} from "./hyperion";

export type ActionStamp = {
  /** @timestamp from Hyperion action row when present */
  timestamp?: string;
  /** global_sequence as decimal string */
  globalSequence?: string;
};

export type PageState = {
  account: string;
  filter?: string;
  limit: number;
  /** Last successfully shown page's skip (0 for first) */
  skip: number;
  /** Cursor from last row — preferred */
  after?: string;
  /** Exclusive upper global_sequence for next older page when sorting desc */
  beforeGlobalSequence?: string;
};

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

function fail(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

export function initialPage(input: {
  account: string;
  filter?: string;
  limit?: number;
}): { ok: false; reason: string } | { ok: true; state: PageState } {
  const limit = input.limit ?? 20;
  if (!Number.isInteger(limit) || limit < 1 || limit > HISTORY_LIMIT_MAX) {
    return fail(`limit must be 1..${HISTORY_LIMIT_MAX}`);
  }
  if (!input.account) return fail("account required");
  return {
    ok: true,
    state: {
      account: input.account,
      filter: input.filter,
      limit,
      skip: 0,
    },
  };
}

/**
 * Advance after a successful response. Pass the last action on the page
 * (oldest when sort=desc) so the next query does not re-fetch the same rows.
 */
export function advancePage(
  state: PageState,
  lastOnPage: ActionStamp | null,
  receivedCount: number
): { ok: false; reason: string } | { ok: true; state: PageState; done: boolean } {
  if (receivedCount < 0 || !Number.isInteger(receivedCount)) {
    return fail("receivedCount must be a non-negative integer");
  }
  if (receivedCount === 0 || receivedCount < state.limit) {
    return { ok: true, state, done: true };
  }
  if (!lastOnPage) {
    return fail("need last row stamp to advance without a blind deep skip");
  }

  if (lastOnPage.timestamp && ISO.test(lastOnPage.timestamp)) {
    return {
      ok: true,
      done: false,
      state: {
        ...state,
        after: undefined, // when sort=desc, next older page uses before
        // Hyperion: for sort=desc, use `before` = last timestamp to go older
        skip: 0,
        // store as after for nextCursor compatibility when host flips sort
        // actual query builder uses before when set via toQuery
        beforeGlobalSequence: lastOnPage.globalSequence,
        // reuse after field to mean "bound time" in toQuery for desc pages
        ...{ boundBefore: lastOnPage.timestamp } as object,
      },
    };
  }

  if (lastOnPage.globalSequence && /^\d+$/.test(lastOnPage.globalSequence)) {
    return {
      ok: true,
      done: false,
      state: {
        ...state,
        skip: 0,
        beforeGlobalSequence: lastOnPage.globalSequence,
      },
    };
  }

  const next = nextCursor(state.skip, state.limit, null);
  if ("skip" in next && next.skip > HISTORY_SKIP_MAX) {
    return fail(`skip would exceed ${HISTORY_SKIP_MAX}; stop or use a tighter filter`);
  }
  return {
    ok: true,
    done: false,
    state: {
      ...state,
      skip: "skip" in next ? next.skip : state.skip + state.limit,
    },
  };
}

/** Map page state to a HistoryQuery (sort desc by default). */
export function toQuery(state: PageState & { boundBefore?: string }): HistoryQuery {
  const q: HistoryQuery = {
    account: state.account,
    filter: state.filter,
    limit: state.limit,
    sort: "desc",
  };
  const boundBefore = (state as { boundBefore?: string }).boundBefore;
  if (boundBefore && ISO.test(boundBefore)) {
    q.before = boundBefore;
  } else if (state.after && ISO.test(state.after)) {
    q.after = state.after;
  } else if (state.skip > 0) {
    q.skip = state.skip;
  }
  if (state.beforeGlobalSequence && !q.before && !q.after) {
    // exclusive upper bound style: 0-(seq-1) when possible
    try {
      const seq = BigInt(state.beforeGlobalSequence);
      if (seq > 0n) {
        q.global_sequence = `0-${(seq - 1n).toString()}`;
      }
    } catch {
      /* ignore */
    }
  }
  return q;
}

export function buildPageRequest(
  origin: string,
  state: PageState
): { ok: false; reason: string } | { ok: true; request: UnsentHistory } {
  return buildActions(origin, toQuery(state));
}

/** Deep skip is the expensive path — UI should surface this. */
export function prefersSkip(state: PageState): boolean {
  return state.skip > 0 && !state.after && !state.beforeGlobalSequence;
}

export function refusesSkipBeyondCap(skip: number): boolean {
  return !Number.isInteger(skip) || skip < 0 || skip > HISTORY_SKIP_MAX;
}
