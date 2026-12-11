import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { healthBgColor, healthColor, healthDisplayLabel } from '@/src/theme'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'
import { formatAgeHours, formatUsd } from '@/src/format'
import type { TokenRiskDetail } from '@/src/types'

function authorityBadge(disabled: boolean | null): { text: string; color: string } {
  if (disabled === true) return { text: 'Revoked', color: PALETTE.positive }
  if (disabled === false) return { text: 'Active', color: PALETTE.negative }
  return { text: 'Unverified', color: PALETTE.warning }
}

export function HealthGauge({ detail }: { detail: TokenRiskDetail }) {
  const { healthScore } = detail
  const accent = healthColor(healthScore.label)
  const badgeBg = healthBgColor(healthScore.label)

  const liqFdvPct =
    detail.fdvUsd && detail.fdvUsd > 0 ? `${((detail.liquidityUsd / detail.fdvUsd) * 100).toFixed(1)}%` : '—'
  const totalTx = detail.buysH24 + detail.sellsH24
  const buyPct = totalTx > 0 ? `${Math.round((detail.buysH24 / totalTx) * 100)}% Buys` : '—'
  const mintInfo = authorityBadge(detail.mintAuthorityDisabled)
  const freezeInfo = authorityBadge(detail.freezeAuthorityDisabled)

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.scoreCol}>
          <Text style={styles.kicker}>Liquidity Health</Text>
          <View style={styles.scoreLine}>
            <Text style={[styles.scoreBig, { color: accent }]}>{healthScore.total}</Text>
            <Text style={styles.scoreMax}>/ 100</Text>
          </View>
        </View>

        <View style={[styles.labelPill, { backgroundColor: badgeBg }]}>
          <Text style={[styles.labelText, { color: accent }]}>{healthDisplayLabel(healthScore.label)}</Text>
        </View>
      </View>

      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${healthScore.total}%`, backgroundColor: accent }]} />
      </View>

      <View style={styles.grid}>
        <View style={styles.cell}>
          <Text style={styles.cellLabel}>Liq / FDV ({healthScore.breakdown.liquidityFdv}/30)</Text>
          <Text style={styles.cellValue}>{liqFdvPct}</Text>
          <Text style={styles.cellSub}>
            {formatUsd(detail.liquidityUsd)} / {formatUsd(detail.fdvUsd)}
          </Text>
        </View>

        <View style={styles.cell}>
          <Text style={styles.cellLabel}>24h Flow ({healthScore.breakdown.buySellPressure}/25)</Text>
          <Text style={styles.cellValue}>{buyPct}</Text>
          <Text style={styles.cellSub}>
            {detail.buysH24}B / {detail.sellsH24}S
          </Text>
        </View>

        <View style={styles.cell}>
          <Text style={styles.cellLabel}>Pool Age ({healthScore.breakdown.poolAge}/20)</Text>
          <Text style={styles.cellValue}>{formatAgeHours(detail.poolAgeHours)}</Text>
          <Text style={styles.cellSub}>
            {detail.holdersCount ? `${detail.holdersCount.toLocaleString()} holders` : detail.dex}
          </Text>
        </View>

        <View style={styles.cell}>
          <Text style={styles.cellLabel}>Authorities ({healthScore.breakdown.authoritySafety}/25)</Text>
          <Text style={[styles.cellSubStrong, { color: mintInfo.color }]}>Mint: {mintInfo.text}</Text>
          <Text style={[styles.cellSubStrong, { color: freezeInfo.color }]}>Freeze: {freezeInfo.text}</Text>
        </View>
      </View>

      {healthScore.warnings.length > 0 ? (
        <View style={styles.warningsBox}>
          {healthScore.warnings.map((w) => (
            <Text key={w} style={styles.warningText}>
              • {w}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={styles.disclaimer}>{detail.disclaimer}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: PALETTE.surface,
    borderColor: PALETTE.borderSubtle,
    borderWidth: 1,
    borderRadius: RADII.card,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scoreCol: {
    gap: SPACING.xs,
  },
  kicker: {
    ...TYPOGRAPHY.microLabel,
    color: PALETTE.textSecondary,
  },
  scoreLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.xs,
  },
  scoreBig: {
    fontFamily: FONTS.black,
    fontSize: 32,
    fontVariant: ['tabular-nums'],
  },
  scoreMax: {
    fontFamily: FONTS.bold,
    color: PALETTE.textSecondary,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  labelPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.pill,
  },
  labelText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  barTrack: {
    height: 8,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.surfacePressed,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  cell: {
    width: '48.5%',
    backgroundColor: PALETTE.canvas,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  cellLabel: {
    ...TYPOGRAPHY.microLabel,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  cellValue: {
    ...TYPOGRAPHY.metricValue,
    color: PALETTE.textPrimary,
  },
  cellSub: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  cellSubStrong: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  warningsBox: {
    backgroundColor: PALETTE.warningSoft,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  warningText: {
    fontFamily: FONTS.semiBold,
    color: PALETTE.warning,
    fontSize: 12,
  },
  disclaimer: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
})
