/**
 * Educational eosio::regproxy shape.
 * Does not broadcast. Does not measure proxied stake.
 *
 * isproxy true = this account may be named as someone else's proxy.
 * It is not a vote for producers by itself.
 */

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

export type Auth = { actor: string; permission: string };

export type ChainAction = {
  account: string;
  name: string;
  authorization: Auth[];
  data: Record<string, unknown>;
};

export function buildRegProxy(input: {
  proxy: string;
  isproxy: boolean;
  permission?: string;
}): { ok: false; reason: string } | { ok: true; action: ChainAction } {
  if (!NAME.test(input.proxy)) return { ok: false, reason: "proxy must be an Antelope name" };
  if (typeof input.isproxy !== "boolean") {
    return { ok: false, reason: "isproxy must be a boolean" };
  }
  return {
    ok: true,
    action: {
      account: "eosio",
      name: "regproxy",
      authorization: [{ actor: input.proxy, permission: input.permission ?? "active" }],
      data: {
        proxy: input.proxy,
        isproxy: input.isproxy,
      },
    },
  };
}

/** Registering as proxy does not cast votes for any producer. */
export function regProxyIsNotVoteproducer(): true {
  return true;
}

/** Voters still call voteproducer with proxy set to this account. */
export function votersStillCallVoteproducer(): true {
  return true;
}
