import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { healthBgColor, healthDisplayLabel, healthTextColor } from '@/src/theme'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'
import { formatAgeHours, formatUsd } from '@/src/format'
import type { TokenRiskDetail } from '@/src/types'

function authorityState(disabled: boolean | null): {
  text: string
  color: string
  icon: 'checkmark-circle' | 'alert-circle' | 'help-circle'
} {
  if (disabled === true) {
    return { text: 'Revoked', color: PALETTE.positive, icon: 'checkmark-circle' }
  }
  if (disabled === false) {
    return { text: 'Active', color: PALETTE.negative, icon: 'alert-circle' }
  }
  return { text: 'Unverified', color: PALETTE.warningText, icon: 'help-circle' }
}

export function HealthGauge({ detail }: { detail: TokenRiskDetail }) {
  const { healthScore } = detail
  const badgeBg = healthBgColor(healthScore.label)
  const badgeText = healthTextColor(healthScore.label)
  const isHighRisk = healthScore.label === 'HIGH_RISK'
  const barColor = isHighRisk ? PALETTE.negative : PALETTE.primary
  const warningBg = isHighRisk ? PALETTE.negative : PALETTE.warning
  const warningTextColor = isHighRisk ? PALETTE.onNegative : PALETTE.onWarning

  const liqFdvPct =
    detail.fdvUsd && detail.fdvUsd > 0 ? `${((detail.liquidityUsd / detail.fdvUsd) * 100).toFixed(1)}%` : '—'
  const totalTx = detail.buysH24 + detail.sellsH24
  const buyPct = totalTx > 0 ? `${Math.round((detail.buysH24 / totalTx) * 100)}% Buys` : '—'
  const mintInfo = authorityState(detail.mintAuthorityDisabled)
  const freezeInfo = authorityState(detail.freezeAuthorityDisabled)

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.scoreCol}>
          <Text style={styles.kicker}>Liquidity Health</Text>
          <View style={styles.scoreLine}>
            <Text style={[styles.scoreBig, isHighRisk && { color: PALETTE.negative }]}>
              {healthScore.total}
            </Text>
            <Text style={styles.scoreMax}>/ 100</Text>
          </View>
        </View>

        <View style={[styles.labelPill, { backgroundColor: badgeBg }]}>
          <Text style={[styles.labelText, { color: badgeText }]}>
            {healthDisplayLabel(healthScore.label)}
          </Text>
        </View>
      </View>

      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${healthScore.total}%`, backgroundColor: barColor }]} />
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
          <View style={styles.authRow}>
            <Ionicons name={mintInfo.icon} size={14} color={mintInfo.color} />
            <Text style={styles.authText}>Mint: {mintInfo.text}</Text>
          </View>
          <View style={styles.authRow}>
            <Ionicons name={freezeInfo.icon} size={14} color={freezeInfo.color} />
            <Text style={styles.authText}>Freeze: {freezeInfo.text}</Text>
          </View>
        </View>
      </View>

      {healthScore.warnings.length > 0 ? (
        <View style={[styles.warningsBox, { backgroundColor: warningBg }]}>
          {healthScore.warnings.map((w) => (
            <View key={w} style={styles.warningRow}>
              <Ionicons name="alert-circle" size={15} color={warningTextColor} />
              <Text style={[styles.warningText, { color: warningTextColor }]}>{w}</Text>
            </View>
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
    color: PALETTE.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  scoreMax: {
    fontFamily: FONTS.bold,
    color: PALETTE.textSecondary,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  labelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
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
  authRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  authText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: PALETTE.textPrimary,
  },
  warningsBox: {
    backgroundColor: PALETTE.canvas,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  warningText: {
    flex: 1,
    fontFamily: FONTS.semiBold,
    color: PALETTE.textPrimary,
    fontSize: 12,
  },
  disclaimer: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
})
