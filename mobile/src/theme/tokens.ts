export const PALETTE = {
  canvas: '#FFFFFF',
  surface: '#F4F4F5',
  surfacePressed: '#E4E4E7',
  borderSubtle: '#E4E4E7',
  textPrimary: '#09090B',
  textSecondary: '#52525B',
  primary: '#F59E0B',
  primaryText: '#B45309',
  primarySoft: 'rgba(245, 158, 11, 0.16)',
  onPrimary: '#09090B',
  positive: '#16A34A',
  positiveSoft: 'rgba(22, 163, 74, 0.14)',
  onPositive: '#FFFFFF',
  warning: '#F59E0B',
  warningText: '#B45309',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  onWarning: '#09090B',
  negative: '#DC2626',
  negativeSoft: 'rgba(220, 38, 38, 0.12)',
  onNegative: '#FFFFFF',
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
  { bg: 'rgba(245, 158, 11, 0.18)', text: '#B45309' },
  { bg: 'rgba(9, 9, 11, 0.08)', text: '#09090B' },
  { bg: 'rgba(22, 163, 74, 0.16)', text: '#15803D' },
  { bg: 'rgba(113, 113, 122, 0.14)', text: '#3F3F46' },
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
  sm: 10,
  md: 14,
  card: 20,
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
    fontSize: 22,
    letterSpacing: -0.4,
  },
  tokenTicker: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    letterSpacing: 0.2,
  },
  metricValue: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    fontVariant: ['tabular-nums' as const],
  },
  microLabel: {
    fontFamily: FONTS.medium,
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
