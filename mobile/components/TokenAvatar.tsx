import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { FONTS, getAvatarTint, RADII } from '@/src/theme/tokens'

function getTickerInitials(symbol: string): string {
  const clean = symbol.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
  if (!clean) return '?'
  return clean.slice(0, 2)
}

export function TokenAvatar({ symbol }: { symbol: string }) {
  const tint = getAvatarTint(symbol)
  return (
    <View style={[styles.avatar, { backgroundColor: tint.bg }]}>
      <Text style={[styles.avatarText, { color: tint.text }]}>{getTickerInitials(symbol)}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  avatar: {
    width: 36,
    height: 36,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
  },
})
