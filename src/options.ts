/**
 * Which kind of host can answer which question, and how hard a UI may retry.
 * This file does not open a socket and does not hold a key.
 *
 * A chain node you run yourself still is not Hyperion, AtomicAssets, or Alcor.
 * Light API can list every token balance and still is not action history.
 */

export type Family = "chain" | "hyperion" | "atomic" | "alcor" | "light" | "directory";

export type Need =
  | "wax-balance"
  | "cpu-ram"
  | "action-history"
  | "nft-inventory"
  | "nft-sale"
  | "spot-book"
  | "all-token-balances"
  | "guild-health";

export type ChoiceId =
  | "public-chain"
  | "own-nodeos"
  | "hyperion"
  | "atomic-api"
  | "alcor-http"
  | "light-api"
  | "producer-directory";

export type Choice = {
  id: ChoiceId;
  family: Family;
  pays: "you" | "the-guild" | "the-operator";
  covers: readonly Need[];
  never: string;
  doc: string;
};

/** One request in flight per family. A page must not fan out on load. */
export const MAX_IN_FLIGHT = 1;

/** First 429 waits 1s. Each later 429 doubles, and the wait stops growing at 8s. */
export const BACKOFF_START_MS = 1000;
export const BACKOFF_CAP_MS = 8000;

export const CHOICES: readonly Choice[] = [
  {
    id: "public-chain",
    family: "chain",
    pays: "the-guild",
    covers: ["wax-balance", "cpu-ram"],
    never: "Not action history, not an NFT inventory, and not a guild health score. HTTP 200 is not enough: chain_id must be WAX mainnet.",
    doc: "https://docs.wax.io/apis/chain-api.htm",
  },
  {
    id: "own-nodeos",
    family: "chain",
    pays: "you",
    covers: ["wax-balance", "cpu-ram"],
    never: "Running nodeos does not give you Hyperion, AtomicAssets, or the Alcor book. You still check chain_id.",
    doc: "https://docs.wax.io/operate/wax-bp/",
  },
  {
    id: "hyperion",
    family: "hyperion",
    pays: "the-operator",
    covers: ["action-history"],
    never: "Not the removed nodeos history plugin. A chain host that served get_info may 404 this path. Paginate. Do not ask for an unbounded history.",
    doc: "https://hyperion.docs.eosrio.io/api/v2/",
  },
  {
    id: "atomic-api",
    family: "atomic",
    pays: "the-operator",
    covers: ["nft-inventory", "nft-sale"],
    never: "Not get_table_rows over atomicassets, and not the Alcor spot book. Inventory and sales are different paths on the same API family.",
    doc: "https://docs.wax.io/apis/atomic-api.htm",
  },
  {
    id: "alcor-http",
    family: "alcor",
    pays: "the-operator",
    covers: ["spot-book"],
    never: "Not chain state. The documented WAX host is wax.alcor.exchange. A 429 means wait, not an instant retry.",
    doc: "https://docs.alcor.exchange/api/market-data",
  },
  {
    id: "light-api",
    family: "light",
    pays: "the-operator",
    covers: ["all-token-balances"],
    never: "One GET can list every token balance. It is not action history and it is not a path you prefix onto a chain RPC.",
    doc: "https://github.com/cc32d9/eosio_light_api#http-api",
  },
  {
    id: "producer-directory",
    family: "directory",
    pays: "the-operator",
    covers: ["guild-health"],
    never: "A scorecard is not your failover loop. Do not call get_info on every producer to decide who is healthy.",
    doc: "https://validate.eosnation.io/wax/producers/",
  },
];

export function choiceById(id: ChoiceId): Choice {
  const row = CHOICES.find((choice) => choice.id === id);
  if (!row) throw new Error(`unknown choice ${id}`);
  return row;
}

/** True only when this option is allowed to answer that question. */
export function covers(id: ChoiceId, need: Need): boolean {
  return choiceById(id).covers.includes(need);
}

/**
 * Chain state can come from a public guild or from a node you run.
 * History, NFTs, markets, and guild health cannot.
 */
export function picks(need: Need, hasOwnNode: boolean): ChoiceId {
  if (need === "wax-balance" || need === "cpu-ram") return hasOwnNode ? "own-nodeos" : "public-chain";
  if (need === "action-history") return "hyperion";
  if (need === "nft-inventory" || need === "nft-sale") return "atomic-api";
  if (need === "spot-book") return "alcor-http";
  if (need === "all-token-balances") return "light-api";
  return "producer-directory";
}

/** Two jobs share a host list only when they are the same family. */
export function sameHostList(a: Family, b: Family): boolean {
  return a === b;
}

/** A custom origin the user typed is appended to one family list, never copied onto the others. */
export function customOriginFamily(typedFor: Family): Family {
  return typedFor;
}

export function refusesFanOut(requested: number): boolean {
  return !Number.isInteger(requested) || requested > MAX_IN_FLIGHT;
}

/** Wallet keys stay in the signer. None of these read APIs take one. */
export function keyStaysInWallet(): true {
  return true;
}

/**
 * Wait before the next try. Success waits 0.
 * 429 and 5xx back off. Anything else, including 404, does not retry on the same host.
 */
export function backoffMs(status: number, attempt: number): number {
  if (status === 200 || status === 201) return 0;
  if (status !== 429 && (status < 500 || status > 599)) return 0;
  if (!Number.isInteger(attempt) || attempt < 1) return 0;
  const shift = Math.min(attempt - 1, 3);
  return Math.min(BACKOFF_CAP_MS, BACKOFF_START_MS * 2 ** shift);
}

/** True when a 404 on this host should move to the next origin instead of sleeping. */
export function switchHostInstead(status: number): boolean {
  return status === 404 || status === 0;
}
