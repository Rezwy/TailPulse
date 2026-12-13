import React, { useState } from 'react'
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { LAMPORTS_PER_SOL } from '@solana/web3.js'
import { TokenAvatar } from '@/components/TokenAvatar'
import { fetchSwapQuote } from '@/src/api'
import { formatTokenAmount, formatUsd } from '@/src/format'
import { useQuickSwap } from '@/src/hooks/useQuickSwap'
import { FONTS, PALETTE, RADII, SPACING } from '@/src/theme/tokens'

const PRESET_SOL_AMOUNTS = [0.01, 0.05, 0.1, 0.25]

interface OneTapSwapPanelProps {
  tokenAddress: string
  symbol: string
  logoUrl?: string | null
  decimals?: number | null
  priceUsd?: number
}

export function OneTapSwapPanel({
  tokenAddress,
  symbol,
  logoUrl,
  decimals,
  priceUsd,
}: OneTapSwapPanelProps) {
  const [solAmount, setSolAmount] = useState<number>(0.05)
  const { account, isDevnet, executing, txSignature, txError, getExplorerUrl, executeSwap, clearStatus } =
    useQuickSwap()

  const amountLamports = String(Math.round(solAmount * LAMPORTS_PER_SOL))

  const quoteQuery = useQuery({
    queryKey: ['jupiter-quote', tokenAddress, amountLamports],
    queryFn: () =>
      fetchSwapQuote({
        outputMint: tokenAddress,
        amountLamports,
        slippageBps: 150,
      }),
    enabled: !isDevnet,
    staleTime: 10_000,
  })

  const handleSelectAmount = async (amt: number) => {
    await Haptics.selectionAsync()
    setSolAmount(amt)
    clearStatus()
  }

  const handlePressSwap = async () => {
    const cachedQuote = !isDevnet ? (quoteQuery.data ?? (await quoteQuery.refetch()).data) : undefined
    await executeSwap({
      tokenAddress,
      solAmount,
      cachedQuote,
    })
  }

  const formattedOut = quoteQuery.data
    ? formatTokenAmount(quoteQuery.data.outAmount, decimals)
    : null
  const estUsd =
    formattedOut && formattedOut.numeric !== null && priceUsd && priceUsd > 0
      ? `~${formatUsd(formattedOut.numeric * priceUsd)}`
      : null
  const impactPct = quoteQuery.data ? Number(quoteQuery.data.priceImpactPct) * 100 : 0
  const highImpact = Number.isFinite(impactPct) && impactPct >= 3
  const medImpact = Number.isFinite(impactPct) && impactPct >= 1 && impactPct < 3

  return (
    <View style={styles.wrap}>
      <View style={styles.presetsRow}>
        {PRESET_SOL_AMOUNTS.map((amt) => {
          const active = solAmount === amt
          return (
            <Pressable
              key={amt}
              onPress={() => handleSelectAmount(amt)}
              style={[styles.presetPill, active && styles.presetPillActive]}
            >
              <Text style={[styles.presetText, active && styles.presetTextActive]}>{amt} SOL</Text>
            </Pressable>
          )
        })}
      </View>

      <View style={styles.swapStack}>
        <View style={styles.legCard}>
          <View style={styles.legHeader}>
            <Text style={styles.legLabel}>You Pay</Text>
            <View style={[styles.routePill, isDevnet && styles.routePillDevnet]}>
              <Text style={[styles.routeTag, isDevnet && styles.routeTagDevnet]}>
                {isDevnet ? 'Devnet MWA' : 'Jupiter Route'}
              </Text>
            </View>
          </View>
          <View style={styles.legMain}>
            <Text style={styles.bigAmount}>{solAmount}</Text>
            <View style={styles.tokenPill}>
              <TokenAvatar symbol="SOL" size={24} />
              <Text style={styles.tokenPillText}>SOL</Text>
            </View>
          </View>
        </View>

        <View style={styles.swapIconBadge}>
          <Ionicons name="swap-vertical" size={18} color={PALETTE.onPrimary} />
        </View>

        <View style={styles.legCard}>
          <View style={styles.legHeader}>
            <Text style={styles.legLabel}>You Receive</Text>
            {estUsd ? <Text style={styles.estUsd}>{estUsd}</Text> : null}
          </View>

          {isDevnet ? (
            <Text style={styles.devnetNote}>
              Devnet active — tap below to verify native MWA signing with 0.001 SOL.
            </Text>
          ) : quoteQuery.isLoading ? (
            <View style={styles.quoteLoading}>
              <ActivityIndicator size="small" color={PALETTE.primary} />
              <Text style={styles.quoteMuted}>Quoting best route…</Text>
            </View>
          ) : quoteQuery.isError ? (
            <Text style={styles.quoteError}>
              {(quoteQuery.error as Error).message}
            </Text>
          ) : formattedOut ? (
            <View style={styles.legMain}>
              <Text style={styles.bigAmount} numberOfLines={1}>
                {formattedOut.display}
              </Text>
              <View style={styles.tokenPill}>
                <TokenAvatar symbol={symbol} logoUrl={logoUrl} size={24} />
                <Text style={styles.tokenPillText}>{symbol.toUpperCase()}</Text>
              </View>
            </View>
          ) : null}
        </View>
      </View>

      {!isDevnet && quoteQuery.data ? (
        <View style={styles.metaRow}>
          <Text
            style={[
              styles.metaText,
              highImpact && { color: PALETTE.negative, fontFamily: FONTS.bold },
              medImpact && { color: PALETTE.warning, fontFamily: FONTS.semiBold },
            ]}
          >
            {highImpact ? `High Price Impact ${impactPct.toFixed(2)}%` : `Price Impact ${impactPct.toFixed(2)}%`}
          </Text>
          <Text style={styles.metaText}>Slippage 1.5%</Text>
        </View>
      ) : null}

      <Pressable
        disabled={executing}
        onPress={handlePressSwap}
        style={({ pressed }) => [styles.ctaPill, (pressed || executing) && styles.ctaPillPressed]}
      >
        {executing ? (
          <ActivityIndicator size="small" color={PALETTE.onPrimary} />
        ) : (
          <Text style={styles.ctaText}>
            {!account
              ? isDevnet
                ? 'Connect & Test Sign (0.001 SOL)'
                : `Connect & Swap ${solAmount} SOL`
              : isDevnet
                ? 'Sign Devnet Test (0.001 SOL)'
                : `Swap ${solAmount} SOL → ${symbol.toUpperCase()}`}
          </Text>
        )}
      </Pressable>

      {txError ? <Text style={styles.errorText}>{txError}</Text> : null}

      {txSignature ? (
        <Pressable onPress={() => Linking.openURL(getExplorerUrl(`tx/${txSignature}`))} style={styles.successBox}>
          <Text style={styles.successTitle}>Transaction submitted</Text>
          <Text style={styles.successLink} numberOfLines={1}>
            View on Explorer: {txSignature}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    gap: SPACING.md,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  presetPill: {
    flex: 1,
    backgroundColor: PALETTE.surface,
    borderRadius: RADII.pill,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  presetPillActive: {
    backgroundColor: PALETTE.textPrimary,
  },
  presetText: {
    fontFamily: FONTS.bold,
    color: PALETTE.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  presetTextActive: {
    color: PALETTE.canvas,
  },
  swapStack: {
    gap: SPACING.sm,
    position: 'relative',
  },
  legCard: {
    backgroundColor: PALETTE.surface,
    borderRadius: RADII.card,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  legHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  legLabel: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: PALETTE.textSecondary,
  },
  estUsd: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  routePill: {
    backgroundColor: PALETTE.primarySoft,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
  },
  routePillDevnet: {
    backgroundColor: PALETTE.warningSoft,
  },
  routeTag: {
    fontFamily: FONTS.bold,
    color: PALETTE.primaryText,
    fontSize: 11,
  },
  routeTagDevnet: {
    color: PALETTE.warning,
  },
  legMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  bigAmount: {
    flex: 1,
    fontFamily: FONTS.extraBold,
    fontSize: 28,
    color: PALETTE.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  tokenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: PALETTE.surfacePressed,
    borderRadius: RADII.pill,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: SPACING.md,
  },
  tokenPillText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: PALETTE.textPrimary,
  },
  swapIconBadge: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    marginTop: -18,
    zIndex: 2,
    width: 36,
    height: 36,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devnetNote: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  quoteLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  quoteMuted: {
    fontFamily: FONTS.medium,
    color: PALETTE.textSecondary,
    fontSize: 14,
  },
  quoteError: {
    fontFamily: FONTS.medium,
    color: PALETTE.warning,
    fontSize: 13,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xs,
  },
  metaText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  ctaPill: {
    backgroundColor: PALETTE.primary,
    borderRadius: RADII.pill,
    minHeight: 50,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPillPressed: {
    opacity: 0.85,
  },
  ctaText: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.onPrimary,
    fontSize: 15,
  },
  errorText: {
    fontFamily: FONTS.semiBold,
    color: PALETTE.negative,
    fontSize: 12,
  },
  successBox: {
    backgroundColor: PALETTE.positiveSoft,
    borderRadius: RADII.md,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  successTitle: {
    fontFamily: FONTS.bold,
    color: PALETTE.positive,
    fontSize: 12,
  },
  successLink: {
    fontFamily: FONTS.medium,
    color: PALETTE.textPrimary,
    fontSize: 12,
    textDecorationLine: 'underline',
  },
})
