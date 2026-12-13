import React, { useEffect, useState } from 'react'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import {
  Urbanist_400Regular,
  Urbanist_500Medium,
  Urbanist_600SemiBold,
  Urbanist_700Bold,
  Urbanist_800ExtraBold,
  Urbanist_900Black,
  useFonts,
} from '@expo-google-fonts/urbanist'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { WelcomeScreen } from '@/components/WelcomeScreen'
import { PALETTE } from '@/src/theme/tokens'

void SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [showWelcome, setShowWelcome] = useState(true)
  const [fontsLoaded, fontError] = useFonts({
    Urbanist_400Regular,
    Urbanist_500Medium,
    Urbanist_600SemiBold,
    Urbanist_700Bold,
    Urbanist_800ExtraBold,
    Urbanist_900Black,
  })

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync()
    }
  }, [fontsLoaded, fontError])

  if (!fontsLoaded && !fontError) {
    return null
  }

  return (
    <AppProviders>
      {showWelcome ? (
        <WelcomeScreen onDone={() => setShowWelcome(false)} />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: PALETTE.canvas },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="token/[address]" options={{ headerShown: false }} />
        </Stack>
      )}
      <StatusBar style="dark" />
    </AppProviders>
  )
}
