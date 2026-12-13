import React, { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import Clipboard from '@react-native-clipboard/clipboard'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { HealthGauge } from '@/components/HealthGauge'
import { OneTapSwapPanel } from '@/components/OneTapSwapPanel'
import { AttributionFooter } from '@/components/AttributionFooter'
import { TokenAvatar } from '@/components/TokenAvatar'
import { fetchTokenDetail } from '@/src/api'
import { FONTS, PALETTE, RADII, SPACING } from '@/src/theme/tokens'
import { formatPct, formatUsd, shortAddress } from '@/src/format'
import { loadWatchlist, toggleWatchlistItem } from '@/src/watchlist'

export default function TokenDetailScreen() {
  const router = useRouter()
  const { address } = useLocalSearchParams<{ address: string }>()
  const tokenAddress = typeof address === 'string' ? address : ''
  const [copied, setCopied] = useState(false)
  const [isWatched, setIsWatched] = useState(false)

  useFocusEffect(
    useCallback(() => {
      let active = true
      void loadWatchlist().then((items) => {
        if (active) {
          setIsWatched(items.some((e) => e.tokenAddress === tokenAddress))
        }
      })
      return () => {
        active = false
      }
    }, [tokenAddress]),
  )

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

  const handleToggleWatch = async () => {
    const detail = detailQuery.data
    if (!detail) return
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    const { added } = await toggleWatchlistItem({
      tokenAddress: detail.tokenAddress,
      symbol: detail.symbol,
      name: detail.name,
      logoUrl: detail.logoUrl,
      dex: detail.dex,
      priceUsd: detail.priceUsd,
    })
    setIsWatched(added)
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topHeader}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          accessibilityLabel="Back to Radar"
        >
          <Ionicons name="chevron-back" size={20} color={PALETTE.textPrimary} />
        </Pressable>

        {detailQuery.data ? (
          <View style={styles.headerCenter}>
            <TokenAvatar
              symbol={detailQuery.data.symbol}
              logoUrl={detailQuery.data.logoUrl}
              size={28}
            />
            <View style={styles.headerTitleWrap}>
              <Text style={styles.headerSymbol} numberOfLines={1}>
                {detailQuery.data.symbol.toUpperCase()}
              </Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {formatUsd(detailQuery.data.priceUsd)} ·{' '}
                <Text
                  style={{
                    color:
                      detailQuery.data.priceChangeH1 >= 0 ? PALETTE.positive : PALETTE.negative,
                  }}
                >
                  {formatPct(detailQuery.data.priceChangeH1)} 1h
                </Text>
              </Text>
            </View>
          </View>
        ) : (
          <Text style={styles.headerFallback}>{shortAddress(tokenAddress, 5)}</Text>
        )}

        <View style={styles.headerActions}>
          {detailQuery.data ? (
            <Pressable
              onPress={handleToggleWatch}
              style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
              accessibilityLabel={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
            >
              <Ionicons
                name={isWatched ? 'star' : 'star-outline'}
                size={18}
                color={isWatched ? PALETTE.primary : PALETTE.textPrimary}
              />
            </Pressable>
          ) : null}

          <Pressable
            onPress={handleCopyMint}
            style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
            accessibilityLabel="Copy mint address"
          >
            <Ionicons
              name={copied ? 'checkmark' : 'copy-outline'}
              size={17}
              color={copied ? PALETTE.positive : PALETTE.textPrimary}
            />
          </Pressable>
        </View>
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
          <OneTapSwapPanel
            tokenAddress={detailQuery.data.tokenAddress}
            symbol={detailQuery.data.symbol}
            logoUrl={detailQuery.data.logoUrl}
            decimals={detailQuery.data.decimals}
            priceUsd={detailQuery.data.priceUsd}
          />

          <HealthGauge detail={detailQuery.data} />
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    minWidth: 0,
  },
  headerTitleWrap: {
    alignItems: 'flex-start',
    minWidth: 0,
  },
  headerSymbol: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: PALETTE.textPrimary,
  },
  headerSub: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  headerFallback: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: PALETTE.textPrimary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  scroll: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.lg,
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
