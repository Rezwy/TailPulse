import type { HealthLabel } from './types'
import { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY, getAvatarTint } from './theme/tokens'

export { FONTS, PALETTE, RADII, SPACING, TYPOGRAPHY, getAvatarTint }

/**
 * Legacy alias mapped to the centralized TailPulse Black-White-Gold palette.
 */
export const COLORS = {
  bg: PALETTE.canvas,
  surface: PALETTE.surface,
  surfaceAlt: PALETTE.surfacePressed,
  border: PALETTE.borderSubtle,
  text: PALETTE.textPrimary,
  textMuted: PALETTE.textSecondary,
  green: PALETTE.positive,
  greenSoft: PALETTE.positiveSoft,
  amber: PALETTE.warning,
  amberSoft: PALETTE.warningSoft,
  red: PALETTE.negative,
  redSoft: PALETTE.negativeSoft,
  accent: PALETTE.primary,
  accentSoft: PALETTE.primarySoft,
  onAccent: PALETTE.onPrimary,
} as const

export function healthColor(label: HealthLabel): string {
  switch (label) {
    case 'SOLID':
      return PALETTE.positive
    case 'CAUTION':
      return PALETTE.warning
    case 'HIGH_RISK':
      return PALETTE.negative
  }
}

export function healthBgColor(label: HealthLabel): string {
  switch (label) {
    case 'SOLID':
      return PALETTE.positive
    case 'CAUTION':
      return PALETTE.warning
    case 'HIGH_RISK':
      return PALETTE.negative
  }
}

export function healthTextColor(label: HealthLabel): string {
  switch (label) {
    case 'SOLID':
      return PALETTE.onPositive
    case 'CAUTION':
      return PALETTE.onWarning
    case 'HIGH_RISK':
      return PALETTE.onNegative
  }
}

export function healthDisplayLabel(label: HealthLabel): string {
  switch (label) {
    case 'SOLID':
      return 'SAFE'
    case 'CAUTION':
      return 'CAUTION'
    case 'HIGH_RISK':
      return 'HIGH RISK'
  }
}
