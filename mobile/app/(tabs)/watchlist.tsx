import React, { useCallback, useState } from 'react'
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { WalletBar } from '@/components/WalletBar'
import { AttributionFooter } from '@/components/AttributionFooter'
import { TokenAvatar } from '@/components/TokenAvatar'
import { fetchRadar } from '@/src/api'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'
import { formatUsd, shortAddress } from '@/src/format'
import type { WatchlistEntry } from '@/src/types'
import { findTriggeredAlerts, loadWatchlist, syncWatchlistLogos, toggleWatchlistItem, updateWatchlistAlert } from '@/src/watchlist'

export default function WatchlistScreen() {
  const router = useRouter()
  const [entries, setEntries] = useState<WatchlistEntry[]>([])
  const [checking, setChecking] = useState(false)
  const [lastCheckMsg, setLastCheckMsg] = useState<string | null>(null)
  const [isMock, setIsMock] = useState(false)

  useFocusEffect(
    useCallback(() => {
      let active = true
      void loadWatchlist().then(async (loaded) => {
        if (!active) return
        setEntries(loaded)
        if (loaded.some((e) => !e.logoUrl)) {
          try {
            const radar = await fetchRadar('anomalies')
            if (!active) return
            setIsMock(radar.isMock)
            const synced = await syncWatchlistLogos(loaded, radar.items)
            if (active) setEntries(synced)
          } catch {
            // Keep locally loaded watchlist if network is offline
          }
        }
      })
      return () => {
        active = false
      }
    }, []),
  )

  const handleToggleAlert = async (entry: WatchlistEntry, val: boolean) => {
    await Haptics.selectionAsync()
    const next = await updateWatchlistAlert(entry.tokenAddress, { alertsEnabled: val })
    setEntries(next)
  }

  const handleRemove = async (entry: WatchlistEntry) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    const { entries: next } = await toggleWatchlistItem({
      tokenAddress: entry.tokenAddress,
      symbol: entry.symbol,
      name: entry.name,
      dex: entry.dex,
      priceUsd: entry.lastPriceUsd,
    })
    setEntries(next)
  }

  const handleCheckAlerts = async () => {
    setChecking(true)
    setLastCheckMsg(null)
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      const radar = await fetchRadar('anomalies')
      setIsMock(radar.isMock)
      const hits = findTriggeredAlerts(entries, radar.items)
      if (hits.length > 0) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        const summary = hits.map((h) => `${h.entry.symbol}: ${h.reason}`).join('\n')
        setLastCheckMsg(`${hits.length} alert(s) triggered`)
        Alert.alert('TailPulse Anomaly Alert', summary)
      } else {
        setLastCheckMsg('Checked live feed. No thresholds crossed yet.')
      }
    } catch (err) {
      setLastCheckMsg(err instanceof Error ? err.message : 'Check failed')
    } finally {
      setChecking(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <WalletBar />

      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Watchlist</Text>
          <Text style={styles.subtitle}>Saved on this device · Alerts at 2.0x Vol/Liq or +20% 1h</Text>
        </View>
        {entries.length > 0 ? (
          <Pressable
            disabled={checking}
            onPress={handleCheckAlerts}
            style={({ pressed }) => [styles.checkPill, pressed && styles.checkPillPressed]}
          >
            <Text style={styles.checkText}>{checking ? 'Checking…' : 'Check now'}</Text>
          </Pressable>
        ) : null}
      </View>

      {lastCheckMsg ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{lastCheckMsg}</Text>
        </View>
      ) : null}

      <FlatList
        data={entries}
        keyExtractor={(e) => e.tokenAddress}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/token/${item.tokenAddress}`)}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <View style={styles.rowTop}>
              <View style={styles.identity}>
                <TokenAvatar symbol={item.symbol} logoUrl={item.logoUrl} size={40} />

                <View style={styles.titleCol}>
                  <Text style={styles.symbol}>${item.symbol.toUpperCase()}</Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {shortAddress(item.tokenAddress, 4)} · Added {formatUsd(item.lastPriceUsd)}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => handleRemove(item)}
                hitSlop={8}
                style={({ pressed }) => [styles.removeBtn, pressed && styles.pillPressed]}
                accessibilityLabel={`Remove ${item.symbol} from watchlist`}
              >
                <Ionicons name="trash-outline" size={16} color={PALETTE.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.rowBottom}>
              <Text style={styles.alertRule}>
                Alert ≥ {item.minAnomalyRatioAlert.toFixed(1)}x Vol/Liq or +{item.minPriceChangeH1Alert}% 1h
              </Text>
              <Pressable
                onPress={() => handleToggleAlert(item, !item.alertsEnabled)}
                style={({ pressed }) => [
                  styles.alertTogglePill,
                  item.alertsEnabled && styles.alertTogglePillActive,
                  pressed && styles.pillPressed,
                ]}
              >
                <Ionicons
                  name={item.alertsEnabled ? 'notifications' : 'notifications-off-outline'}
                  size={13}
                  color={item.alertsEnabled ? PALETTE.primary : PALETTE.textSecondary}
                />
                <Text
                  style={[
                    styles.alertToggleText,
                    item.alertsEnabled && styles.alertToggleTextActive,
                  ]}
                >
                  {item.alertsEnabled ? 'Alert On' : 'Alert Off'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Watchlist is empty</Text>
            <Text style={styles.emptySub}>Tap ☆ on any token in Radar to monitor local anomaly alerts.</Text>
            <Pressable onPress={() => router.push('/')} style={styles.emptyCta}>
              <Text style={styles.emptyCtaText}>Browse Radar</Text>
            </Pressable>
          </View>
        }
      />

      <AttributionFooter isMock={isMock} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PALETTE.canvas,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
  },
  headerText: {
    flex: 1,
    gap: SPACING.xs,
  },
  title: {
    ...TYPOGRAPHY.screenTitle,
    color: PALETTE.textPrimary,
  },
  subtitle: {
    ...TYPOGRAPHY.microLabel,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  checkPill: {
    backgroundColor: PALETTE.primary,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  checkPillPressed: {
    opacity: 0.85,
  },
  checkText: {
    fontFamily: FONTS.bold,
    color: PALETTE.onPrimary,
    fontSize: 12,
  },
  banner: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: PALETTE.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  bannerText: {
    fontFamily: FONTS.medium,
    color: PALETTE.textPrimary,
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
    flexGrow: 1,
  },
  card: {
    backgroundColor: PALETTE.surface,
    borderRadius: RADII.card,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  cardPressed: {
    backgroundColor: PALETTE.surfacePressed,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  symbol: {
    ...TYPOGRAPHY.tokenTicker,
    color: PALETTE.textPrimary,
  },
  meta: {
    ...TYPOGRAPHY.microLabel,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillPressed: {
    opacity: 0.75,
  },
  rowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  alertRule: {
    ...TYPOGRAPHY.microLabel,
    color: PALETTE.textSecondary,
    fontVariant: ['tabular-nums'],
    flex: 1,
  },
  alertTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PALETTE.canvas,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
  },
  alertTogglePillActive: {
    backgroundColor: PALETTE.textPrimary,
  },
  alertToggleText: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: PALETTE.textSecondary,
  },
  alertToggleTextActive: {
    color: PALETTE.canvas,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: SPACING.md,
  },
  emptyTitle: {
    fontFamily: FONTS.bold,
    color: PALETTE.textPrimary,
    fontSize: 18,
  },
  emptySub: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  emptyCta: {
    marginTop: SPACING.sm,
    backgroundColor: PALETTE.primary,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
  },
  emptyCtaText: {
    fontFamily: FONTS.bold,
    color: PALETTE.onPrimary,
    fontSize: 14,
  },
})
