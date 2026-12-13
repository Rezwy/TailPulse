import React, { useEffect, useState } from 'react'
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { FONTS, PALETTE, SPACING, TYPOGRAPHY } from '@/src/theme/tokens'

const WELCOME_DURATION_MS = 5000

export function WelcomeScreen({ onDone }: { onDone: () => void }) {
  const [logoOpacity] = useState(() => new Animated.Value(0))
  const [logoScale] = useState(() => new Animated.Value(0.92))
  const [textOpacity] = useState(() => new Animated.Value(0))
  const [textTranslateY] = useState(() => new Animated.Value(12))

  useEffect(() => {
    const useNative = Platform.OS !== 'web'

    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useNative,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useNative,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 650,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useNative,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 650,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useNative,
        }),
      ]),
    ]).start()

    const timer = setTimeout(() => {
      onDone()
    }, WELCOME_DURATION_MS)

    return () => {
      clearTimeout(timer)
    }
  }, [logoOpacity, logoScale, onDone, textOpacity, textTranslateY])

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Animated.View
          style={{
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          }}
        >
          <Image
            source={require('@/assets/images/splash-icon.png')}
            style={styles.logo}
            accessibilityLabel="TailPulse logo"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.textBlock,
            {
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
            },
          ]}
        >
          <Text style={styles.brand}>TAILPULSE</Text>
          <Text style={styles.tagline}>
            Long-Tail Solana Token Radar & One-Tap Execution
          </Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PALETTE.canvas,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.lg,
  },
  logo: {
    width: 104,
    height: 104,
    borderRadius: 26,
  },
  textBlock: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  brand: {
    ...TYPOGRAPHY.brandHeader,
    fontSize: 28,
    letterSpacing: 2.2,
    color: PALETTE.textPrimary,
  },
  tagline: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: PALETTE.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 20,
  },
})
