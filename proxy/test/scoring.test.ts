import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAnomalyRatio, computeHealthScore } from '../src/scoring.ts';

test('computeAnomalyRatio handles normal and zero/invalid liquidity', () => {
  assert.equal(computeAnomalyRatio(250_000, 100_000), 2.5);
  assert.equal(computeAnomalyRatio(100_000, 0), 0);
  assert.equal(computeAnomalyRatio(Number.NaN, 50_000), 0);
});

test('computeHealthScore returns SOLID (100) for mature well-funded revoked token', () => {
  const result = computeHealthScore({
    liquidityUsd: 200_000,
    fdvUsd: 1_000_000,
    buysCount: 600,
    sellsCount: 400,
    poolAgeHours: 24 * 14,
    mintAuthorityDisabled: true,
    freezeAuthorityDisabled: true,
  });

  assert.equal(result.total, 100);
  assert.equal(result.label, 'SOLID');
  assert.deepEqual(result.warnings, []);
});

test('computeHealthScore penalizes active authorities, thin liquidity, young pool, and sell dominance', () => {
  const result = computeHealthScore({
    liquidityUsd: 5_000,
    fdvUsd: 1_000_000,
    buysCount: 20,
    sellsCount: 100,
    poolAgeHours: 3,
    mintAuthorityDisabled: false,
    freezeAuthorityDisabled: false,
  });

  assert.equal(result.total, 10);
  assert.equal(result.label, 'HIGH_RISK');
  assert.ok(result.warnings.includes('Mint authority is still active'));
  assert.ok(result.warnings.includes('Freeze authority is still active'));
  assert.ok(result.warnings.includes('Pool age < 24 hours'));
});
