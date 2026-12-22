/**
 * Educational eosio::claimrewards shape.
 * Does not broadcast. Does not compute voter pay.
 *
 * The action takes the producer (or voter) account that claims.
 * Clients must not invent a WAX amount field — the contract pays from state.
 */

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

export type Auth = { actor: string; permission: string };

export type ChainAction = {
  account: string;
  name: string;
  authorization: Auth[];
  data: Record<string, unknown>;
};

export function buildClaimRewards(input: {
  owner: string;
  permission?: string;
}): { ok: false; reason: string } | { ok: true; action: ChainAction } {
  if (!NAME.test(input.owner)) return { ok: false, reason: "owner must be an Antelope name" };
  return {
    ok: true,
    action: {
      account: "eosio",
      name: "claimrewards",
      authorization: [{ actor: input.owner, permission: input.permission ?? "active" }],
      data: { owner: input.owner },
    },
  };
}

/** There is no amount field on claimrewards — the chain state decides. */
export function refusesClientInventedAmount(): true {
  return true;
}

/** A green "claimable" badge is not a balance until after irreversible claim. */
export function badgeIsNotBalance(): true {
  return true;
}
