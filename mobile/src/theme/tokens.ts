export const PALETTE = {
  canvas: '#09090B',
  surface: '#131316',
  surfacePressed: '#1C1C21',
  borderSubtle: '#27272A',
  textPrimary: '#FAFAFA',
  textSecondary: '#71717A',
  primary: '#F59E0B',
  primarySoft: 'rgba(245, 158, 11, 0.14)',
  onPrimary: '#09090B',
  positive: '#22C55E',
  positiveSoft: 'rgba(34, 197, 94, 0.14)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  negative: '#EF4444',
  negativeSoft: 'rgba(239, 68, 68, 0.14)',
} as const

export const FONTS = {
  regular: 'Urbanist_400Regular',
  medium: 'Urbanist_500Medium',
  semiBold: 'Urbanist_600SemiBold',
  bold: 'Urbanist_700Bold',
  extraBold: 'Urbanist_800ExtraBold',
  black: 'Urbanist_900Black',
} as const

export const AVATAR_TINTS = [
  { bg: 'rgba(245, 158, 11, 0.16)', text: '#F59E0B' },
  { bg: 'rgba(250, 250, 250, 0.10)', text: '#FAFAFA' },
  { bg: 'rgba(34, 197, 94, 0.16)', text: '#22C55E' },
  { bg: 'rgba(161, 161, 170, 0.16)', text: '#FAFAFA' },
] as const

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const

export const RADII = {
  sm: 8,
  md: 12,
  card: 16,
  pill: 999,
} as const

export const TYPOGRAPHY = {
  brandHeader: {
    fontFamily: FONTS.black,
    fontSize: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase' as const,
  },
  screenTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 24,
    letterSpacing: -0.5,
  },
  tokenTicker: {
    fontFamily: FONTS.black,
    fontSize: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase' as const,
  },
  metricValue: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    fontVariant: ['tabular-nums' as const],
  },
  microLabel: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
} as const

export function getAvatarTint(symbol: string): { bg: string; text: string } {
  let hash = 0
  for (let i = 0; i < symbol.length; i += 1) {
    hash = (hash * 31 + symbol.charCodeAt(i)) >>> 0
  }
  return AVATAR_TINTS[hash % AVATAR_TINTS.length]
}
