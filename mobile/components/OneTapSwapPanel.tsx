import React, { useState } from 'react'
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { LAMPORTS_PER_SOL } from '@solana/web3.js'
import { fetchSwapQuote } from '@/src/api'
import { useQuickSwap } from '@/src/hooks/useQuickSwap'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'

const PRESET_SOL_AMOUNTS = [0.01, 0.05, 0.1, 0.25]

interface OneTapSwapPanelProps {
  tokenAddress: string
  symbol: string
}

export function OneTapSwapPanel({ tokenAddress, symbol }: OneTapSwapPanelProps) {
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

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>One-Tap Swap</Text>
        <View style={[styles.routePill, isDevnet && styles.routePillDevnet]}>
          <Text style={[styles.routeTag, isDevnet && styles.routeTagDevnet]}>
            {isDevnet ? 'Devnet MWA' : 'Jupiter'}
          </Text>
        </View>
      </View>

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

      {isDevnet ? (
        <View style={styles.quoteBox}>
          <Text style={styles.quoteMuted}>
            Devnet mode active. Jupiter swaps require Mainnet liquidity; tap below to test live MWA signing with 0.001
            SOL.
          </Text>
        </View>
      ) : (
        <View style={styles.quoteBox}>
          {quoteQuery.isLoading ? (
            <View style={styles.quoteLoading}>
              <ActivityIndicator size="small" color={PALETTE.primary} />
              <Text style={styles.quoteMuted}>Fetching Jupiter quote…</Text>
            </View>
          ) : quoteQuery.isError ? (
            <Text style={styles.quoteError}>Quote unavailable: {(quoteQuery.error as Error).message}</Text>
          ) : quoteQuery.data ? (
            <View style={styles.quoteStats}>
              <Text style={styles.quoteText}>
                Est. Output ({symbol} raw): {Number(quoteQuery.data.outAmount).toLocaleString()}
              </Text>
              <Text style={styles.quoteSub}>
                Price Impact {(Number(quoteQuery.data.priceImpactPct) * 100).toFixed(2)}% · Slippage 1.5%
              </Text>
            </View>
          ) : null}
        </View>
      )}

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
                ? 'CONNECT & TEST SIGN (0.001 SOL)'
                : `CONNECT & BUY ${solAmount} SOL`
              : isDevnet
                ? 'SIGN DEVNET TEST (0.001 SOL)'
                : `BUY ${solAmount} SOL · ${symbol.toUpperCase()}`}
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
  title: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: PALETTE.textPrimary,
  },
  routePill: {
    backgroundColor: PALETTE.primarySoft,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  routePillDevnet: {
    backgroundColor: PALETTE.warningSoft,
  },
  routeTag: {
    fontFamily: FONTS.bold,
    color: PALETTE.primary,
    fontSize: 12,
  },
  routeTagDevnet: {
    color: PALETTE.warning,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  presetPill: {
    flex: 1,
    backgroundColor: PALETTE.canvas,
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
    color: PALETTE.onPrimary,
  },
  quoteBox: {
    backgroundColor: PALETTE.canvas,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  quoteLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  quoteStats: {
    gap: SPACING.xs,
  },
  quoteText: {
    fontFamily: FONTS.bold,
    color: PALETTE.textPrimary,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  quoteSub: {
    ...TYPOGRAPHY.microLabel,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  quoteMuted: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  quoteError: {
    fontFamily: FONTS.medium,
    color: PALETTE.warning,
    fontSize: 12,
  },
  ctaPill: {
    backgroundColor: PALETTE.primary,
    borderRadius: RADII.pill,
    paddingVertical: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPillPressed: {
    opacity: 0.85,
  },
  ctaText: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.onPrimary,
    fontSize: 14,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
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
    fontFamily: FONTS.regular,
    color: PALETTE.textPrimary,
    fontSize: 12,
    textDecorationLine: 'underline',
  },
})
