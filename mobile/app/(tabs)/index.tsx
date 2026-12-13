import React, { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import Clipboard from '@react-native-clipboard/clipboard'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { WalletBar } from '@/components/WalletBar'
import { RadarCard } from '@/components/RadarCard'
import { AttributionFooter } from '@/components/AttributionFooter'
import { fetchRadar } from '@/src/api'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'
import type { RadarItem, RadarMode, WatchlistEntry } from '@/src/types'
import { loadWatchlist, toggleWatchlistItem } from '@/src/watchlist'

const MODES: {
  id: RadarMode
  label: string
  sectionTitle: string
  icon: 'flame' | 'trending-up' | 'sparkles'
}[] = [
  { id: 'anomalies', label: 'Anomalies', sectionTitle: 'Trending Anomalies', icon: 'flame' },
  { id: 'trending', label: 'Trending', sectionTitle: 'Trending Tokens', icon: 'trending-up' },
  { id: 'new', label: 'New Pools', sectionTitle: 'Fresh Solana Pools', icon: 'sparkles' },
]

const BASE58_MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

export default function RadarScreen() {
  const router = useRouter()
  const [mode, setMode] = useState<RadarMode>('anomalies')
  const [searchQuery, setSearchQuery] = useState('')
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
  const trimmedSearch = searchQuery.trim()
  const isMintQuery = BASE58_MINT_RE.test(trimmedSearch)
  const filteredItems = (radarQuery.data?.items ?? []).filter((item) => {
    if (!trimmedSearch) return true
    const q = trimmedSearch.toLowerCase()
    return (
      item.symbol.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.tokenAddress.toLowerCase().includes(q)
    )
  })

  const activeModeMeta = MODES.find((m) => m.id === mode) ?? MODES[0]

  const handlePasteMint = async () => {
    try {
      const text = (await Clipboard.getString()).trim()
      if (text) {
        await Haptics.selectionAsync()
        setSearchQuery(text)
      }
    } catch {
      // Clipboard read may be unavailable on web without permission
    }
  }

  const handleInspectMint = async () => {
    if (!isMintQuery) return
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    router.push(`/token/${trimmedSearch}`)
  }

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
      logoUrl: item.logoUrl,
      dex: item.dex,
      priceUsd: item.priceUsd,
    })
    setWatchlist(entries)
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <WalletBar />

      <View style={styles.searchBar}>
        <Ionicons name="search" size={16} color={PALETTE.textSecondary} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => {
            void handleInspectMint()
          }}
          placeholder="Search token or paste Solana mint…"
          placeholderTextColor={PALETTE.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType={isMintQuery ? 'go' : 'search'}
          style={styles.searchInput}
        />

        {isMintQuery ? (
          <Pressable onPress={handleInspectMint} style={styles.inspectPill}>
            <Text style={styles.inspectText}>Inspect →</Text>
          </Pressable>
        ) : trimmedSearch.length > 0 ? (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8} style={styles.clearPill}>
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        ) : (
          <Pressable onPress={handlePasteMint} hitSlop={8} style={styles.clearPill}>
            <Text style={styles.clearText}>Paste</Text>
          </Pressable>
        )}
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
              <Ionicons
                name={m.icon}
                size={14}
                color={active ? PALETTE.canvas : PALETTE.textSecondary}
              />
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
          data={filteredItems}
          keyExtractor={(item) => `${item.poolAddress}-${item.tokenAddress}`}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{activeModeMeta.sectionTitle}</Text>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={radarQuery.isRefetching}
              onRefresh={() => {
                void radarQuery.refetch()
              }}
              tintColor={PALETTE.primary}
            />
          }
          renderItem={({ item, index }) => (
            <RadarCard
              item={item}
              isWatched={watchedSet.has(item.tokenAddress)}
              isFirst={index === 0}
              isLast={index === filteredItems.length - 1}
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.surface,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.medium,
    color: PALETTE.textPrimary,
    fontSize: 13,
    paddingVertical: SPACING.xs,
  },
  clearPill: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.surfacePressed,
  },
  clearText: {
    fontFamily: FONTS.bold,
    color: PALETTE.textSecondary,
    fontSize: 11,
  },
  inspectPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.textPrimary,
  },
  inspectText: {
    fontFamily: FONTS.bold,
    color: PALETTE.canvas,
    fontSize: 12,
  },
  filterBar: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: PALETTE.canvas,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.surface,
  },
  filterPillActive: {
    backgroundColor: PALETTE.textPrimary,
  },
  filterPillPressed: {
    opacity: 0.85,
  },
  filterText: {
    fontFamily: FONTS.semiBold,
    color: PALETTE.textSecondary,
    fontSize: 12,
  },
  filterTextActive: {
    fontFamily: FONTS.bold,
    color: PALETTE.canvas,
  },
  sectionHeader: {
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    ...TYPOGRAPHY.screenTitle,
    fontSize: 19,
    color: PALETTE.textPrimary,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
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
