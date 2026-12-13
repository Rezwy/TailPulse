import React from 'react'
import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FONTS, PALETTE, SPACING } from '@/src/theme/tokens'

export default function TabsLayout() {
  const insets = useSafeAreaInsets()
  const bottomInset = Math.max(SPACING.xl, insets.bottom)

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: PALETTE.canvas,
          borderTopColor: PALETTE.borderSubtle,
          borderTopWidth: 1,
          height: 62 + bottomInset,
          paddingTop: SPACING.sm,
          paddingBottom: bottomInset,
        },
        tabBarItemStyle: {
          paddingVertical: 0,
          justifyContent: 'center',
        },
        tabBarIconStyle: {
          marginTop: 0,
          marginBottom: 2,
        },
        tabBarActiveTintColor: PALETTE.textPrimary,
        tabBarInactiveTintColor: PALETTE.textSecondary,
        tabBarLabelStyle: {
          fontFamily: FONTS.bold,
          fontSize: 12,
          lineHeight: 16,
          includeFontPadding: false,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Radar',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'pulse' : 'pulse-outline'}
              size={22}
              color={focused ? PALETTE.textPrimary : PALETTE.textSecondary}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="watchlist"
        options={{
          title: 'Watchlist',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'star' : 'star-outline'}
              size={21}
              color={focused ? PALETTE.textPrimary : PALETTE.textSecondary}
            />
          ),
        }}
      />
    </Tabs>
  )
}
