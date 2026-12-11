import React from 'react'
import { Tabs } from 'expo-router'
import { Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FONTS, PALETTE, SPACING } from '@/src/theme/tokens'

export default function TabsLayout() {
  const insets = useSafeAreaInsets()
  const bottomInset = Math.max(SPACING.sm, insets.bottom)

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: PALETTE.canvas,
          borderTopColor: PALETTE.borderSubtle,
          borderTopWidth: 1,
          height: 60 + bottomInset,
          paddingTop: SPACING.sm,
          paddingBottom: bottomInset,
        },
        tabBarItemStyle: {
          paddingVertical: SPACING.xs,
        },
        tabBarIconStyle: {
          height: 22,
          marginBottom: 2,
        },
        tabBarActiveTintColor: PALETTE.textPrimary,
        tabBarInactiveTintColor: PALETTE.textSecondary,
        tabBarLabelStyle: {
          fontFamily: FONTS.bold,
          fontSize: 12,
          lineHeight: 16,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Radar',
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontFamily: FONTS.bold, fontSize: 16, lineHeight: 20 }}>◉</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="watchlist"
        options={{
          title: 'Watchlist',
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontFamily: FONTS.bold, fontSize: 16, lineHeight: 20 }}>★</Text>
          ),
        }}
      />
    </Tabs>
  )
}
