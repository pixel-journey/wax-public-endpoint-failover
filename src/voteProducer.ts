/**
 * Educational eosio::voteproducer shape.
 * Does not broadcast. Does not score producers.
 *
 * Either vote through a proxy OR list producers — not both with a non-empty mix
 * that confuses the UI. An empty producers list with empty proxy abstains.
 */

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

export const MAX_PRODUCERS = 30;

export type Auth = { actor: string; permission: string };

export type ChainAction = {
  account: string;
  name: string;
  authorization: Auth[];
  data: Record<string, unknown>;
};

export function buildVoteProducer(input: {
  voter: string;
  /** Empty string = no proxy. */
  proxy: string;
  producers: readonly string[];
  permission?: string;
}): { ok: false; reason: string } | { ok: true; action: ChainAction; mode: "proxy" | "direct" | "abstain" } {
  if (!NAME.test(input.voter)) return { ok: false, reason: "voter must be an Antelope name" };
  if (input.proxy !== "" && !NAME.test(input.proxy)) {
    return { ok: false, reason: "proxy must be empty or an Antelope name" };
  }
  if (input.producers.length > MAX_PRODUCERS) {
    return { ok: false, reason: `at most ${MAX_PRODUCERS} producers` };
  }
  const seen = new Set<string>();
  for (const p of input.producers) {
    if (!NAME.test(p)) return { ok: false, reason: `producer is not an Antelope name: ${p}` };
    if (seen.has(p)) return { ok: false, reason: "producers must be unique" };
    seen.add(p);
  }
  if (input.proxy !== "" && input.producers.length > 0) {
    return { ok: false, reason: "use either a proxy or a producer list, not both" };
  }
  const sorted = [...input.producers].sort();
  const mode =
    input.proxy !== "" ? "proxy" : sorted.length === 0 ? "abstain" : "direct";

  return {
    ok: true,
    mode,
    action: {
      account: "eosio",
      name: "voteproducer",
      authorization: [{ actor: input.voter, permission: input.permission ?? "active" }],
      data: {
        voter: input.voter,
        proxy: input.proxy,
        producers: sorted,
      },
    },
  };
}

/** A checked UI box is not a vote until a signed transaction is irreversible. */
export function uiToggleIsNotVote(): true {
  return true;
}
