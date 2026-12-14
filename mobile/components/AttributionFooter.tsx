import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { FONTS, PALETTE, RADII, SPACING } from '@/src/theme/tokens'

export function AttributionFooter({ isMock = false }: { isMock?: boolean }) {
  return (
    <View style={styles.footer}>
      <Text style={styles.text}>Data by Coingecko API</Text>
      {isMock ? (
        <View style={styles.mockBadge}>
          <Text style={styles.mockText}>Mock fallback</Text>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: PALETTE.canvas,
  },
  text: {
    fontFamily: FONTS.regular,
    color: PALETTE.textSecondary,
    fontSize: 11,
  },
  mockBadge: {
    backgroundColor: PALETTE.warning,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  mockText: {
    fontFamily: FONTS.bold,
    color: PALETTE.onWarning,
    fontSize: 11,
  },
})
