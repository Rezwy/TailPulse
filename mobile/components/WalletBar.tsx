import React, { useState } from 'react'
import { ActivityIndicator, Alert, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import * as Haptics from 'expo-haptics'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { useAccountGetBalance } from '@/features/account/use-account-get-balance'
import { useNetwork } from '@/features/network/use-network'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'
import { shortAddress } from '@/src/format'
import { lamportsToSol } from '@/utils/lamports-to-sol'

function ConnectedBalance({
  address,
}: {
  address: NonNullable<ReturnType<typeof useMobileWallet>['account']>['publicKey']
}) {
  const { data } = useAccountGetBalance({ address })
  if (data === undefined) return null
  return <Text style={styles.balanceText}>{lamportsToSol(data).toFixed(3)} SOL</Text>
}

export function WalletBar() {
  const { account, connect, disconnect } = useMobileWallet()
  const { networks, selectedNetwork, setSelectedNetwork } = useNetwork()
  const [busy, setBusy] = useState(false)

  const isDevnet = selectedNetwork.id === 'solana:devnet'

  const handleToggleNetwork = async () => {
    await Haptics.selectionAsync()
    const next = networks.find((n) => n.id !== selectedNetwork.id)
    if (next) setSelectedNetwork(next)
  }

  const handleWalletPress = async () => {
    if (busy) return
    setBusy(true)
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      if (account) {
        await disconnect()
      } else {
        await connect()
      }
    } catch (err) {
      console.warn('[WalletBar] MWA action error:', err)
      if (Platform.OS === 'web') {
        Alert.alert(
          'Android MWA Required',
          'Mobile Wallet Adapter connects to Phantom or Solflare on Android APK builds.',
        )
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <Image
          source={require('@/assets/images/splash-icon.png')}
          style={styles.brandLogo}
          accessibilityLabel="TailPulse logo"
        />
        <Text style={styles.brand}>TAILPULSE</Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={handleToggleNetwork}
          style={({ pressed }) => [styles.netPill, isDevnet && styles.netPillDevnet, pressed && styles.pillPressed]}
        >
          <Text style={[styles.netText, isDevnet && styles.netTextDevnet]}>{isDevnet ? 'Devnet' : 'Mainnet'}</Text>
        </Pressable>

        <Pressable
          onPress={handleWalletPress}
          style={({ pressed }) => [
            styles.walletPill,
            account && styles.walletPillConnected,
            pressed && styles.pillPressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator size="small" color={account ? PALETTE.primary : PALETTE.onPrimary} />
          ) : account ? (
            <View style={styles.connectedInner}>
              <Text style={styles.walletTextConnected}>{shortAddress(account.publicKey.toBase58(), 4)}</Text>
              <ConnectedBalance address={account.publicKey} />
            </View>
          ) : (
            <Text style={styles.walletText}>Connect</Text>
          )}
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: PALETTE.canvas,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  brandLogo: {
    width: 28,
    height: 28,
    borderRadius: RADII.pill,
  },
  brand: {
    ...TYPOGRAPHY.brandHeader,
    color: PALETTE.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  netPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.borderSubtle,
  },
  netPillDevnet: {
    backgroundColor: PALETTE.textPrimary,
    borderColor: PALETTE.textPrimary,
  },
  netText: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.textPrimary,
    fontSize: 12,
  },
  netTextDevnet: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.primary,
  },
  walletPill: {
    backgroundColor: PALETTE.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    minHeight: 34,
    justifyContent: 'center',
  },
  walletPillConnected: {
    backgroundColor: PALETTE.surface,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: PALETTE.borderSubtle,
  },
  pillPressed: {
    opacity: 0.85,
  },
  walletText: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.onPrimary,
    fontSize: 12,
  },
  connectedInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  walletTextConnected: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.textPrimary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  balanceText: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.primaryText,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
})
