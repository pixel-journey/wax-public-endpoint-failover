/**
 * Pure health scoring for chain-family origins.
 * Does not fetch. Host supplies get_info view + optional 429 timestamps.
 */

import {
  readInfo,
  STALE_AFTER_SEC,
  WAX_MAINNET_CHAIN_ID,
  type InfoView,
} from "./producers";

export type HealthBand = "healthy" | "degraded" | "unusable";

export type OriginProbeInput = {
  origin: string;
  /** Parsed get_info fields; omit if the probe failed */
  info?: InfoView;
  /** Unix seconds when the host clock was sampled */
  nowSec: number;
  /** Last HTTP status from a probe (optional) */
  lastStatus?: number;
  /** Unix seconds of last 429 (optional) */
  last429AtSec?: number;
};

export type OriginHealth = {
  origin: string;
  band: HealthBand;
  score: number;
  reasons: string[];
  mayPush: boolean;
  executed: false;
};

/** Backoff windows matching options.ts teaching sequence (1s,2s,4s,8s) — use last only. */
export const COOLDOWN_AFTER_429_SEC = 8;

export function scoreOrigin(probe: OriginProbeInput): OriginHealth {
  const reasons: string[] = [];
  let score = 100;

  if (probe.lastStatus === 429) {
    score -= 40;
    reasons.push("HTTP 429 rate limited");
  } else if (probe.lastStatus !== undefined && probe.lastStatus >= 500) {
    score -= 50;
    reasons.push(`HTTP ${probe.lastStatus}`);
  } else if (probe.lastStatus !== undefined && probe.lastStatus >= 400) {
    score -= 30;
    reasons.push(`HTTP ${probe.lastStatus}`);
  }

  if (probe.last429AtSec !== undefined) {
    const age = probe.nowSec - probe.last429AtSec;
    if (age >= 0 && age < COOLDOWN_AFTER_429_SEC) {
      score -= 25;
      reasons.push(`429 cooldown ${COOLDOWN_AFTER_429_SEC - age}s remaining`);
    }
  }

  if (!probe.info) {
    score = Math.min(score, 20);
    reasons.push("no get_info body");
    return {
      origin: probe.origin,
      band: "unusable",
      score: Math.max(0, score),
      reasons,
      mayPush: false,
      executed: false,
    };
  }

  const read = readInfo(probe.info, probe.nowSec);
  if (!read.ok) {
    score = Math.min(score, 10);
    reasons.push(read.reason);
    return {
      origin: probe.origin,
      band: "unusable",
      score: Math.max(0, score),
      reasons,
      mayPush: false,
      executed: false,
    };
  }

  if (read.stale) {
    score -= 45;
    reasons.push(`head stale ${read.headAgeSec}s (limit ${STALE_AFTER_SEC}s)`);
  } else if (read.headAgeSec > 30) {
    score -= 10;
    reasons.push(`head age ${read.headAgeSec}s`);
  }

  score = Math.max(0, Math.min(100, score));
  let band: HealthBand = "healthy";
  if (score < 40) band = "unusable";
  else if (score < 70) band = "degraded";

  const mayPush = band !== "unusable" && !read.stale;

  return {
    origin: probe.origin,
    band,
    score,
    reasons: reasons.length ? reasons : ["ok"],
    mayPush,
    executed: false,
  };
}

/** Rank probes best score first; stable by input order on ties. */
export function rankByHealth(probes: readonly OriginProbeInput[]): OriginHealth[] {
  return probes
    .map((p, index) => ({ health: scoreOrigin(p), index }))
    .sort((a, b) => b.health.score - a.health.score || a.index - b.index)
    .map((x) => x.health);
}

export function waxChainId(): string {
  return WAX_MAINNET_CHAIN_ID;
}
