import React, { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { WalletBar } from '@/components/WalletBar'
import { RadarCard } from '@/components/RadarCard'
import { AttributionFooter } from '@/components/AttributionFooter'
import { fetchRadar } from '@/src/api'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'
import type { RadarItem, RadarMode, WatchlistEntry } from '@/src/types'
import { loadWatchlist, toggleWatchlistItem } from '@/src/watchlist'

const MODES: { id: RadarMode; label: string }[] = [
  { id: 'anomalies', label: 'Anomalies' },
  { id: 'trending', label: 'Trending' },
  { id: 'new', label: 'New Pools' },
]

export default function RadarScreen() {
  const router = useRouter()
  const [mode, setMode] = useState<RadarMode>('anomalies')
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([])

  useFocusEffect(
    useCallback(() => {
      let active = true
      void loadWatchlist().then((items) => {
        if (active) setWatchlist(items)
      })
      return () => {
        active = false
      }
    }, []),
  )

  const radarQuery = useQuery({
    queryKey: ['radar', mode],
    queryFn: () => fetchRadar(mode),
    refetchInterval: 30_000,
  })

  const watchedSet = new Set(watchlist.map((w) => w.tokenAddress))

  const handleModeChange = async (next: RadarMode) => {
    await Haptics.selectionAsync()
    setMode(next)
  }

  const handleToggleWatch = async (item: RadarItem) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    const { entries } = await toggleWatchlistItem({
      tokenAddress: item.tokenAddress,
      symbol: item.symbol,
      name: item.name,
      dex: item.dex,
      priceUsd: item.priceUsd,
    })
    setWatchlist(entries)
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <WalletBar />

      <View style={styles.headerBlock}>
        <Text style={styles.screenTitle}>Radar</Text>
        <Text style={styles.screenSubtitle}>Solana pools moving faster than their liquidity</Text>
      </View>

      <View style={styles.filterBar}>
        {MODES.map((m) => {
          const active = mode === m.id
          return (
            <Pressable
              key={m.id}
              onPress={() => handleModeChange(m.id)}
              style={({ pressed }) => [
                styles.filterPill,
                active && styles.filterPillActive,
                pressed && styles.filterPillPressed,
              ]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{m.label}</Text>
            </Pressable>
          )
        })}
      </View>

      {radarQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={PALETTE.primary} />
          <Text style={styles.muted}>Scanning Solana pools…</Text>
        </View>
      ) : radarQuery.isError ? (
        <View style={styles.center}>
          <Text style={styles.errorTitle}>Could not reach TailPulse proxy</Text>
          <Text style={styles.muted}>{(radarQuery.error as Error).message}</Text>
          <Pressable onPress={() => radarQuery.refetch()} style={styles.retryPill}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={radarQuery.data?.items ?? []}
          keyExtractor={(item) => `${item.poolAddress}-${item.tokenAddress}`}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={radarQuery.isRefetching}
              onRefresh={() => {
                void radarQuery.refetch()
              }}
              tintColor={PALETTE.primary}
            />
          }
          renderItem={({ item }) => (
            <RadarCard
              item={item}
              isWatched={watchedSet.has(item.tokenAddress)}
              onPress={() => router.push(`/token/${item.tokenAddress}`)}
              onToggleWatch={() => handleToggleWatch(item)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.muted}>No pools matched this filter yet.</Text>
            </View>
          }
        />
      )}

      <AttributionFooter isMock={radarQuery.data?.isMock ?? false} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PALETTE.canvas,
  },
  headerBlock: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,
    gap: SPACING.xs,
  },
  screenTitle: {
    ...TYPOGRAPHY.screenTitle,
    color: PALETTE.textPrimary,
  },
  screenSubtitle: {
    ...TYPOGRAPHY.microLabel,
    color: PALETTE.textSecondary,
  },
  filterBar: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: PALETTE.canvas,
  },
  filterPill: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.surface,
  },
  filterPillActive: {
    backgroundColor: PALETTE.textPrimary,
  },
  filterPillPressed: {
    backgroundColor: PALETTE.surfacePressed,
  },
  filterText: {
    fontFamily: FONTS.semiBold,
    color: PALETTE.textSecondary,
    fontSize: 12,
  },
  filterTextActive: {
    fontFamily: FONTS.bold,
    color: PALETTE.onPrimary,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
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
  errorTitle: {
    fontFamily: FONTS.bold,
    color: PALETTE.negative,
    fontSize: 16,
  },
  retryPill: {
    backgroundColor: PALETTE.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADII.pill,
    marginTop: SPACING.sm,
  },
  retryText: {
    fontFamily: FONTS.bold,
    color: PALETTE.onPrimary,
    fontSize: 14,
  },
})
