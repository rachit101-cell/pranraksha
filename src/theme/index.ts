// src/theme/index.ts
// PranRaksha Design System — Light Theme Only

export const COLORS = {
  // Brand — Teal (safety, life, trust)
  primary:        '#1D9E75',
  primaryMid:     '#5DCAA5',
  primaryLight:   '#E1F5EE',
  primaryDark:    '#0F6E56',
  primaryDeep:    '#085041',

  // Emergency — Coral-Red (urgency, alerts, crashes)
  emergency:      '#D85A30',
  emergencyMid:   '#F0997B',
  emergencyLight: '#FAECE7',
  emergencyDark:  '#993C1D',

  // Warning — Amber (caution, moderate severity)
  warning:        '#EF9F27',
  warningLight:   '#FAEEDA',
  warningDark:    '#854F0B',

  // Info — Blue (information, ambulance tracking)
  info:           '#378ADD',
  infoLight:      '#E6F1FB',
  infoDark:       '#185FA5',

  // AI — Purple (triage AI, Claude features)
  ai:             '#534AB7',
  aiLight:        '#EEEDFE',
  aiMid:          '#AFA9EC',
  aiDark:         '#3C3489',

  // Success — Green (resolved, safe)
  success:        '#639922',
  successLight:   '#EAF3DE',
  successDark:    '#3B6D11',

  // Neutrals
  background:     '#FFFFFF',
  surface:        '#F8FAFB',
  surfaceAlt:     '#F1F5F9',
  surfaceDeep:    '#E9EEF4',

  // Text
  text:           '#0F172A',
  textSecondary:  '#475569',
  textTertiary:   '#94A3B8',
  textInverse:    '#FFFFFF',

  // Borders
  border:         '#E2E8F0',
  borderStrong:   '#CBD5E1',
  borderFocus:    '#1D9E75',

  // Shadows
  shadow:         'rgba(15,23,42,0.08)',
  shadowMd:       'rgba(15,23,42,0.12)',

  white:          '#FFFFFF',
  black:          '#0F172A',
  transparent:    'transparent',
};

export const TYPOGRAPHY = {
  // Font sizes
  xs:   11,
  sm:   12,
  base: 14,
  md:   15,
  lg:   17,
  xl:   20,
  xxl:  24,
  xxxl: 30,
  hero: 38,

  // Font weights (React Native uses string weights)
  regular:  '400' as const,
  medium:   '500' as const,
  semibold: '600' as const,
  bold:     '700' as const,

  // Line heights
  tight:    1.25,
  snug:     1.4,
  normal:   1.6,
  relaxed:  1.75,
};

export const SPACING = {
  xs:   4,
  sm:   8,
  md:   12,
  base: 16,
  lg:   20,
  xl:   24,
  xxl:  32,
  xxxl: 48,
};

export const RADIUS = {
  sm:   6,
  md:   10,
  lg:   14,
  xl:   20,
  xxl:  28,
  full: 999,
};

export const SHADOWS = {
  sm: {
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: COLORS.shadowMd,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: COLORS.shadowMd,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const SEVERITY_COLORS = {
  1: { bg: COLORS.successLight, text: COLORS.successDark, border: COLORS.success },
  2: { bg: '#EAF3DE',            text: '#3B6D11',          border: '#639922' },
  3: { bg: COLORS.warningLight,  text: COLORS.warningDark,  border: COLORS.warning },
  4: { bg: COLORS.emergencyLight,text: COLORS.emergencyDark,border: COLORS.emergency },
  5: { bg: '#FCDADA',            text: '#791F1F',           border: '#E24B4A' },
};

export default {
  COLORS,
  TYPOGRAPHY,
  SPACING,
  RADIUS,
  SHADOWS,
  SEVERITY_COLORS,
};
