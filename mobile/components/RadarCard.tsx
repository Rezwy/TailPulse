import React from 'react'
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { TokenAvatar } from '@/components/TokenAvatar'
import { useQuickSwap } from '@/src/hooks/useQuickSwap'
import { healthBgColor, healthColor, healthDisplayLabel } from '@/src/theme'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'
import { formatPct, formatUsd } from '@/src/format'
import type { RadarItem } from '@/src/types'

const QUICK_BUY_AMOUNTS = [0.02, 0.05] as const

interface RadarCardProps {
  item: RadarItem
  isWatched: boolean
  onPress: () => void
  onToggleWatch: () => void
}

function formatDexName(dex: string): string {
  const trimmed = dex.trim()
  if (!trimmed) return 'Solana DEX'
  return trimmed
    .split(/[-_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

export function RadarCard({ item, isWatched, onPress, onToggleWatch }: RadarCardProps) {
  const { isDevnet, executing, executingAmount, txSignature, txError, getExplorerUrl, executeSwap } = useQuickSwap()

  const isPositive = item.priceChangeH1 >= 0
  const badgeColor = healthColor(item.quickHealthLabel)
  const badgeBg = healthBgColor(item.quickHealthLabel)

  return (
    <View style={styles.card}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.mainArea, pressed && styles.mainAreaPressed]}>
        <View style={styles.topRow}>
          <View style={styles.identity}>
            <TokenAvatar symbol={item.symbol} />

            <View style={styles.titleCol}>
              <Text style={styles.ticker} numberOfLines={1}>
                ${item.symbol.toUpperCase()}
              </Text>
              <Text style={styles.dexLabel} numberOfLines={1}>
                {formatDexName(item.dex)} · {formatUsd(item.priceUsd)}
              </Text>
            </View>
          </View>

          <View style={styles.rightCluster}>
            <View style={[styles.healthPill, { backgroundColor: badgeBg }]}>
              <Text style={[styles.healthText, { color: badgeColor }]}>
                {healthDisplayLabel(item.quickHealthLabel)} {item.quickHealthScore}
              </Text>
            </View>

            <Pressable
              hitSlop={8}
              onPress={onToggleWatch}
              style={styles.starBtn}
              accessibilityLabel={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
            >
              <Text style={[styles.starText, isWatched && styles.starActive]}>{isWatched ? '★' : '☆'}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCol}>
            <Text style={styles.metricLabel}>1H VOL</Text>
            <View style={styles.metricValueLine}>
              <Text style={styles.metricPrimary}>{formatUsd(item.volumeH1Usd)}</Text>
              <Text style={[styles.metricSub, item.anomalyRatio >= 1.5 && { color: PALETTE.primary }]}>
                {item.anomalyRatio.toFixed(2)}x
              </Text>
            </View>
          </View>

          <View style={[styles.metricCol, styles.metricColRight]}>
            <Text style={styles.metricLabel}>LIQUIDITY · 1H</Text>
            <View style={styles.metricValueLine}>
              <Text style={styles.metricPrimary}>{formatUsd(item.liquidityUsd)}</Text>
              <Text style={[styles.metricSub, { color: isPositive ? PALETTE.positive : PALETTE.negative }]}>
                {formatPct(item.priceChangeH1)}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>

      <View style={styles.quickBuyRow}>
        {QUICK_BUY_AMOUNTS.map((amount, index) => {
          const isPrimary = index === 0
          const isLoading = executingAmount === amount
          return (
            <Pressable
              key={amount}
              disabled={executing}
              onPress={() => {
                void executeSwap({ tokenAddress: item.tokenAddress, solAmount: amount })
              }}
              style={({ pressed }) => [
                styles.quickBuyPill,
                isPrimary ? styles.quickBuyPrimary : styles.quickBuySecondary,
                pressed && styles.quickBuyPressed,
                executing && !isLoading && styles.quickBuyDisabled,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={isPrimary ? PALETTE.onPrimary : PALETTE.primary} />
              ) : (
                <Text
                  style={[styles.quickBuyText, isPrimary ? styles.quickBuyTextPrimary : styles.quickBuyTextSecondary]}
                >
                  {isDevnet ? `TEST ${amount} SOL` : `BUY ${amount} SOL`}
                </Text>
              )}
            </Pressable>
          )
        })}
      </View>

      {txError ? <Text style={styles.txErrorText}>{txError}</Text> : null}

      {txSignature ? (
        <Pressable onPress={() => Linking.openURL(getExplorerUrl(`tx/${txSignature}`))} style={styles.txSuccessPill}>
          <Text style={styles.txSuccessText} numberOfLines={1}>
            Swap sent · View on Explorer
          </Text>
        </Pressable>
      ) : null}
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
  mainArea: {
    gap: SPACING.md,
    borderRadius: RADII.md,
  },
  mainAreaPressed: {
    backgroundColor: PALETTE.surfacePressed,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
    minWidth: 0,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: SPACING.xs,
  },
  ticker: {
    ...TYPOGRAPHY.tokenTicker,
    color: PALETTE.textPrimary,
  },
  dexLabel: {
    ...TYPOGRAPHY.microLabel,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  healthPill: {
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  healthText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  starBtn: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.xs,
  },
  starText: {
    fontFamily: FONTS.bold,
    color: PALETTE.textSecondary,
    fontSize: 18,
  },
  starActive: {
    color: PALETTE.primary,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: SPACING.md,
  },
  metricCol: {
    gap: SPACING.xs,
  },
  metricColRight: {
    alignItems: 'flex-end',
  },
  metricLabel: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  metricValueLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
  },
  metricPrimary: {
    fontFamily: FONTS.bold,
    color: PALETTE.textPrimary,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  metricSub: {
    fontFamily: FONTS.bold,
    color: PALETTE.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  quickBuyRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  quickBuyPill: {
    flex: 1,
    minHeight: 40,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  quickBuyPrimary: {
    backgroundColor: PALETTE.primary,
  },
  quickBuySecondary: {
    backgroundColor: PALETTE.primarySoft,
  },
  quickBuyPressed: {
    opacity: 0.85,
  },
  quickBuyDisabled: {
    opacity: 0.55,
  },
  quickBuyText: {
    fontFamily: FONTS.extraBold,
    fontSize: 13,
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  quickBuyTextPrimary: {
    color: PALETTE.onPrimary,
  },
  quickBuyTextSecondary: {
    color: PALETTE.primary,
  },
  txErrorText: {
    fontFamily: FONTS.semiBold,
    color: PALETTE.negative,
    fontSize: 12,
  },
  txSuccessPill: {
    backgroundColor: PALETTE.positiveSoft,
    borderRadius: RADII.pill,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
  },
  txSuccessText: {
    fontFamily: FONTS.bold,
    color: PALETTE.positive,
    fontSize: 12,
  },
})
