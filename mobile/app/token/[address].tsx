import React, { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import Clipboard from '@react-native-clipboard/clipboard'
import * as Haptics from 'expo-haptics'
import { WalletBar } from '@/components/WalletBar'
import { HealthGauge } from '@/components/HealthGauge'
import { OneTapSwapPanel } from '@/components/OneTapSwapPanel'
import { AttributionFooter } from '@/components/AttributionFooter'
import { TokenAvatar } from '@/components/TokenAvatar'
import { fetchTokenDetail } from '@/src/api'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'
import { formatPct, formatUsd, shortAddress } from '@/src/format'

export default function TokenDetailScreen() {
  const router = useRouter()
  const { address } = useLocalSearchParams<{ address: string }>()
  const tokenAddress = typeof address === 'string' ? address : ''
  const [copied, setCopied] = useState(false)

  const detailQuery = useQuery({
    queryKey: ['token-detail', tokenAddress],
    queryFn: () => fetchTokenDetail(tokenAddress),
    enabled: Boolean(tokenAddress),
  })

  const handleCopyMint = async () => {
    if (!tokenAddress) return
    Clipboard.setString(tokenAddress)
    await Haptics.selectionAsync()
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <WalletBar />

      <View style={styles.navBar}>
        <Pressable onPress={() => router.back()} style={styles.backPill}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Pressable onPress={handleCopyMint} style={styles.mintPill}>
          <Text style={styles.mintText}>{copied ? 'Mint copied' : `Mint ${shortAddress(tokenAddress, 5)}`}</Text>
        </Pressable>
      </View>

      {detailQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={PALETTE.primary} />
          <Text style={styles.muted}>Analyzing on-chain liquidity & authorities…</Text>
        </View>
      ) : detailQuery.isError || !detailQuery.data ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>
            {detailQuery.error instanceof Error ? detailQuery.error.message : 'Token detail unavailable'}
          </Text>
          <Pressable onPress={() => detailQuery.refetch()} style={styles.retryPill}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.heroCard}>
            <View style={styles.heroLeft}>
              <TokenAvatar symbol={detailQuery.data.symbol} />
              <View style={styles.titleCol}>
                <Text style={styles.symbol}>${detailQuery.data.symbol.toUpperCase()}</Text>
                <Text style={styles.name} numberOfLines={1}>
                  {detailQuery.data.name} · {detailQuery.data.dex}
                </Text>
              </View>
            </View>
            <View style={styles.heroRight}>
              <Text style={styles.price}>{formatUsd(detailQuery.data.priceUsd)}</Text>
              <Text
                style={[
                  styles.change,
                  {
                    color: detailQuery.data.priceChangeH1 >= 0 ? PALETTE.positive : PALETTE.negative,
                  },
                ]}
              >
                {formatPct(detailQuery.data.priceChangeH1)} 1h
              </Text>
            </View>
          </View>

          <HealthGauge detail={detailQuery.data} />

          <OneTapSwapPanel tokenAddress={detailQuery.data.tokenAddress} symbol={detailQuery.data.symbol} />
        </ScrollView>
      )}

      <AttributionFooter isMock={detailQuery.data?.isMock ?? false} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PALETTE.canvas,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.surface,
  },
  backText: {
    fontFamily: FONTS.bold,
    color: PALETTE.textPrimary,
    fontSize: 12,
  },
  mintPill: {
    backgroundColor: PALETTE.surface,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  mintText: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  scroll: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.md,
  },
  heroCard: {
    backgroundColor: PALETTE.surface,
    borderColor: PALETTE.borderSubtle,
    borderWidth: 1,
    borderRadius: RADII.card,
    padding: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
  },
  heroLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minWidth: 0,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: SPACING.xs,
  },
  heroRight: {
    alignItems: 'flex-end',
    gap: SPACING.xs,
  },
  symbol: {
    ...TYPOGRAPHY.tokenTicker,
    fontSize: 20,
    color: PALETTE.textPrimary,
  },
  name: {
    ...TYPOGRAPHY.microLabel,
    color: PALETTE.textSecondary,
  },
  price: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: PALETTE.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  change: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: SPACING.md,
  },
  muted: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  errorText: {
    fontFamily: FONTS.semiBold,
    color: PALETTE.negative,
    fontSize: 14,
    textAlign: 'center',
  },
  retryPill: {
    backgroundColor: PALETTE.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADII.pill,
  },
  retryText: {
    fontFamily: FONTS.bold,
    color: PALETTE.onPrimary,
    fontSize: 14,
  },
})
