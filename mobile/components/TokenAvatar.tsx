import React, { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { FONTS, getAvatarTint, PALETTE } from '@/src/theme/tokens'

function getTickerInitials(symbol: string): string {
  const clean = symbol.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  if (!clean) return '?'
  return clean.slice(0, 2)
}

export function TokenAvatar({
  symbol,
  logoUrl,
  size = 40,
}: {
  symbol: string
  logoUrl?: string | null
  size?: number
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const tint = getAvatarTint(symbol)
  const radius = size / 2

  if (logoUrl && !imgFailed) {
    return (
      <Image
        source={{ uri: logoUrl }}
        onError={() => setImgFailed(true)}
        style={[
          styles.image,
          { width: size, height: size, borderRadius: radius },
        ]}
      />
    )
  }

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: tint.bg,
        },
      ]}
    >
      <Text style={[styles.avatarText, { color: tint.text, fontSize: Math.round(size * 0.34) }]}>
        {getTickerInitials(symbol)}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: PALETTE.surfacePressed,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FONTS.extraBold,
  },
})
