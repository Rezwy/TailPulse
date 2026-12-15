import React, { useState } from 'react'
import { ActivityIndicator, Alert, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import Clipboard from '@react-native-clipboard/clipboard'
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
  return <Text style={styles.balanceText}>{lamportsToSol(data).toFixed(2)} SOL</Text>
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
    if (account) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      const fullAddress = account.publicKey.toBase58()
      if (Platform.OS === 'web') {
        await disconnect()
        return
      }
      Alert.alert(
        'Wallet Connected',
        `${shortAddress(fullAddress, 6)} • ${selectedNetwork.label}`,
        [
          {
            text: 'Copy Address',
            onPress: () => {
              Clipboard.setString(fullAddress)
              void Haptics.selectionAsync()
            },
          },
          {
            text: 'Disconnect',
            style: 'destructive',
            onPress: () => {
              void disconnect()
            },
          },
          { text: 'Cancel', style: 'cancel' },
        ],
        { cancelable: true },
      )
      return
    }

    setBusy(true)
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      await connect()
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
        <Text style={styles.brand} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          TAILPULSE
        </Text>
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
              <Text style={styles.walletTextConnected} numberOfLines={1}>
                {shortAddress(account.publicKey.toBase58(), 3)}
              </Text>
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
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: PALETTE.canvas,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  brandLogo: {
    width: 24,
    height: 24,
    borderRadius: RADII.pill,
  },
  brand: {
    ...TYPOGRAPHY.brandHeader,
    fontSize: 14,
    letterSpacing: 0.8,
    color: PALETTE.textPrimary,
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  netPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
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
    fontSize: 11,
  },
  netTextDevnet: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.primary,
  },
  walletPill: {
    backgroundColor: PALETTE.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    minHeight: 30,
    justifyContent: 'center',
  },
  walletPillConnected: {
    backgroundColor: PALETTE.surface,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: PALETTE.borderSubtle,
  },
  pillPressed: {
    opacity: 0.85,
  },
  walletText: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.onPrimary,
    fontSize: 11,
  },
  connectedInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  walletTextConnected: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.textPrimary,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  balanceText: {
    fontFamily: FONTS.extraBold,
    color: PALETTE.primaryText,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
})
