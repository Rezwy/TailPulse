import type { HealthLabel, HealthScoreResult } from './types.ts';

export interface HealthScoreInput {
  liquidityUsd: number;
  fdvUsd: number | null;
  buysCount: number;
  sellsCount: number;
  poolAgeHours: number | null;
  mintAuthorityDisabled: boolean | null;
  freezeAuthorityDisabled: boolean | null;
}

/**
 * Computes 1-hour volume-to-liquidity ratio used to detect short-term momentum anomalies.
 */
export function computeAnomalyRatio(volumeH1Usd: number, liquidityUsd: number): number {
  if (!Number.isFinite(volumeH1Usd) || !Number.isFinite(liquidityUsd) || liquidityUsd <= 0) {
    return 0;
  }
  return Number((volumeH1Usd / liquidityUsd).toFixed(2));
}

function scoreLiquidityFdv(liquidityUsd: number, fdvUsd: number | null, warnings: string[]): number {
  if (!fdvUsd || fdvUsd <= 0 || liquidityUsd <= 0) {
    warnings.push('FDV or liquidity unavailable');
    return 10;
  }
  const ratio = liquidityUsd / fdvUsd;
  if (ratio >= 0.15) return 30;
  if (ratio >= 0.05) return 20;
  if (ratio >= 0.01) {
    warnings.push('Thin liquidity relative to FDV (< 5%)');
    return 10;
  }
  warnings.push('Extreme FDV dilution (Liq/FDV < 1%)');
  return 0;
}

function scoreBuySellPressure(buys: number, sells: number, warnings: string[]): number {
  const total = buys + sells;
  if (total <= 0) {
    warnings.push('No recent trade flow');
    return 10;
  }
  const buyRatio = buys / total;
  if (buyRatio >= 0.45 && buyRatio <= 0.78) return 25;
  if (buyRatio > 0.78) {
    warnings.push('Heavily one-sided buy pressure');
    return 18;
  }
  if (buyRatio >= 0.35) {
    warnings.push('Elevated sell pressure');
    return 15;
  }
  warnings.push('Heavy sell dominance (< 35% buys)');
  return 5;
}

function scorePoolAge(poolAgeHours: number | null, warnings: string[]): number {
  if (poolAgeHours === null || !Number.isFinite(poolAgeHours) || poolAgeHours < 0) {
    warnings.push('Pool age unknown');
    return 8;
  }
  if (poolAgeHours >= 24 * 7) return 20;
  if (poolAgeHours >= 24) return 12;
  warnings.push('Pool age < 24 hours');
  return 5;
}

function scoreAuthoritySafety(
  mintDisabled: boolean | null,
  freezeDisabled: boolean | null,
  warnings: string[],
): number {
  let score = 0;

  if (mintDisabled === true) {
    score += 15;
  } else if (mintDisabled === false) {
    warnings.push('Mint authority is still active');
  } else {
    score += 7;
    warnings.push('Mint authority status unverified');
  }

  if (freezeDisabled === true) {
    score += 10;
  } else if (freezeDisabled === false) {
    warnings.push('Freeze authority is still active');
  } else {
    score += 5;
    warnings.push('Freeze authority status unverified');
  }

  return score;
}

export function healthLabelFromTotal(total: number): HealthLabel {
  if (total >= 75) return 'SOLID';
  if (total >= 45) return 'CAUTION';
  return 'HIGH_RISK';
}

/**
 * Deterministic TailPulse Liquidity Health Score (0-100) matching the PRD rubric.
 */
export function computeHealthScore(input: HealthScoreInput): HealthScoreResult {
  const warnings: string[] = [];

  const liquidityFdv = scoreLiquidityFdv(input.liquidityUsd, input.fdvUsd, warnings);
  const buySellPressure = scoreBuySellPressure(input.buysCount, input.sellsCount, warnings);
  const poolAge = scorePoolAge(input.poolAgeHours, warnings);
  const authoritySafety = scoreAuthoritySafety(
    input.mintAuthorityDisabled,
    input.freezeAuthorityDisabled,
    warnings,
  );

  const total = Math.max(0, Math.min(100, liquidityFdv + buySellPressure + poolAge + authoritySafety));

  return {
    total,
    label: healthLabelFromTotal(total),
    breakdown: {
      liquidityFdv,
      buySellPressure,
      poolAge,
      authoritySafety,
    },
    warnings,
  };
}
