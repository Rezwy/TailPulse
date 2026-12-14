import React from 'react'
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { TokenAvatar } from '@/components/TokenAvatar'
import { useQuickSwap } from '@/src/hooks/useQuickSwap'
import { healthBgColor, healthDisplayLabel, healthTextColor } from '@/src/theme'
import { FONTS, PALETTE, RADII, SPACING } from '@/src/theme/tokens'
import { formatPct, formatUsd } from '@/src/format'
import type { RadarItem } from '@/src/types'

const QUICK_BUY_SOL = 0.02

interface RadarCardProps {
  item: RadarItem
  isWatched: boolean
  isFirst?: boolean
  isLast?: boolean
  onPress: () => void
  onToggleWatch: () => void
}

function formatDexName(dex: string): string {
  const trimmed = dex.trim()
  if (!trimmed) return 'DEX'
  return trimmed
    .split(/[-_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

export function RadarCard({ item, isWatched, isFirst = false, isLast = false, onPress, onToggleWatch }: RadarCardProps) {
  const { isDevnet, executing, txSignature, txError, getExplorerUrl, executeSwap } = useQuickSwap()

  const isPositive = item.priceChangeH1 >= 0
  const badgeColor = healthTextColor(item.quickHealthLabel)
  const badgeBg = healthBgColor(item.quickHealthLabel)

  return (
    <View
      style={[
        styles.rowCard,
        isFirst && styles.rowFirst,
        isLast && styles.rowLast,
        !isLast && styles.rowDivider,
      ]}
    >
      <Pressable onPress={onPress} style={({ pressed }) => [styles.mainTouch, pressed && styles.rowPressed]}>
        <View style={styles.topRow}>
          <TokenAvatar symbol={item.symbol} logoUrl={item.logoUrl} size={42} />

          <View style={styles.identityCol}>
            <Text style={styles.ticker} numberOfLines={1}>
              {item.symbol.toUpperCase()}
            </Text>
            <Text style={styles.subLine} numberOfLines={1}>
              {formatDexName(item.dex)} · {formatUsd(item.liquidityUsd)} Liq
            </Text>
          </View>

          <View style={styles.priceCol}>
            <Text style={styles.priceText}>{formatUsd(item.priceUsd)}</Text>
            <Text style={[styles.pctText, { color: isPositive ? PALETTE.positive : PALETTE.negative }]}>
              {formatPct(item.priceChangeH1)} 1h
            </Text>
          </View>
        </View>
      </Pressable>

      <View style={styles.bottomRow}>
        <View style={styles.badgesGroup}>
          <View style={[styles.scorePill, { backgroundColor: badgeBg }]}>
            <Text style={[styles.scoreText, { color: badgeColor }]}>
              {healthDisplayLabel(item.quickHealthLabel)} {item.quickHealthScore}
            </Text>
          </View>

          <View style={styles.ratioPill}>
            <Text style={styles.ratioText}>{item.anomalyRatio.toFixed(1)}x Vol</Text>
          </View>
        </View>

        <View style={styles.actionsGroup}>
          <Pressable
            hitSlop={8}
            onPress={onToggleWatch}
            style={styles.starBtn}
            accessibilityLabel={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
          >
            <Ionicons
              name={isWatched ? 'star' : 'star-outline'}
              size={18}
              color={isWatched ? PALETTE.primaryText : PALETTE.textSecondary}
            />
          </Pressable>

          <Pressable
            disabled={executing}
            onPress={() => {
              void executeSwap({ tokenAddress: item.tokenAddress, solAmount: QUICK_BUY_SOL })
            }}
            style={({ pressed }) => [styles.quickPill, pressed && styles.quickPressed]}
            accessibilityLabel={`Quick buy ${QUICK_BUY_SOL} SOL of ${item.symbol}`}
          >
            {executing ? (
              <ActivityIndicator size="small" color={PALETTE.canvas} />
            ) : (
              <Text style={styles.quickText}>
                {isDevnet ? 'Test Sign' : `Buy ${QUICK_BUY_SOL} SOL`}
              </Text>
            )}
          </Pressable>
        </View>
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
  rowCard: {
    backgroundColor: PALETTE.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  rowFirst: {
    borderTopLeftRadius: RADII.card,
    borderTopRightRadius: RADII.card,
  },
  rowLast: {
    borderBottomLeftRadius: RADII.card,
    borderBottomRightRadius: RADII.card,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.borderSubtle,
  },
  mainTouch: {
    borderRadius: RADII.sm,
  },
  rowPressed: {
    opacity: 0.72,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  identityCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  ticker: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    color: PALETTE.textPrimary,
  },
  subLine: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  priceCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  priceText: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: PALETTE.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  pctText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingTop: 2,
  },
  badgesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  scorePill: {
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  scoreText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  ratioPill: {
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    backgroundColor: PALETTE.canvas,
    borderWidth: 1,
    borderColor: PALETTE.borderSubtle,
  },
  ratioText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: PALETTE.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  starBtn: {
    padding: 4,
  },
  quickPill: {
    backgroundColor: PALETTE.textPrimary,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPressed: {
    opacity: 0.85,
  },
  quickText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: PALETTE.canvas,
    fontVariant: ['tabular-nums'],
  },
  txErrorText: {
    fontFamily: FONTS.semiBold,
    color: PALETTE.negative,
    fontSize: 12,
  },
  txSuccessPill: {
    backgroundColor: PALETTE.positive,
    borderRadius: RADII.pill,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
  },
  txSuccessText: {
    fontFamily: FONTS.bold,
    color: PALETTE.onPositive,
    fontSize: 12,
  },
})
