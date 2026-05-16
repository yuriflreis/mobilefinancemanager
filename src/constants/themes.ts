export type ThemeMode = 'light' | 'dark';

// ============= CONSTANTES ESTÁTICAS =============

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  round: 50,
};

export const FontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
};

export const FontWeights = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const Shadows = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
};

// ============= TEMAS DINÂMICOS =============

export interface Theme {
  mode: ThemeMode;
  colors: {
    background: string;
    card: string;
    cardBorder: string;
    text: string;
    textSecondary: string;
    textTertiary: string;
    primary: string;
    primaryDark: string;
    primaryLight: string;
    accent: string;
    accentLight: string;
    success: string;
    danger: string;
    error: string;
    warning: string;
    warningLight: string;
    info: string;
    successLight: string;
    income: string;
    expense: string;
    transfer: string;
    border: string;
    shadow: string;
    overlay: string;
    modalBackground: string;
    inputBackground: string;
    placeholder: string;
    disabled: string;
    divider: string;
  };
}

export const lightTheme: Theme = {
  mode: 'light',
  colors: {
    background: '#F5F5F5',
    card: '#FFFFFF',
    cardBorder: '#E0E0E0',
    text: '#212121',
    textSecondary: '#757575',
    textTertiary: '#9E9E9E',
    primary: '#0fc473',
    primaryDark: '#00695C',
    primaryLight: '#4DB6AC',
    accent: '#1976D2',
    accentLight: '#64B5F6',
    success: '#4CAF50',
    successLight: '#C8E6C9',
    danger: '#F44336',
    error: '#F44336',
    warning: '#FF9800',
    warningLight: '#FFE0B2',
    info: '#2196F3',
    income: '#4CAF50',
    expense: '#F44336',
    transfer: '#2196F3',
    border: '#E0E0E0',
    shadow: '#000000',
    overlay: 'rgba(0, 0, 0, 0.5)',
    modalBackground: '#FFFFFF',
    inputBackground: '#F5F5F5',
    placeholder: '#9E9E9E',
    disabled: '#BDBDBD',
    divider: '#E0E0E0',
  },
};

export const darkTheme: Theme = {
  mode: 'dark',
  colors: {
    background: '#121212',
    card: '#1E1E1E',
    cardBorder: '#2C2C2C',
    text: '#FFFFFF',
    textSecondary: '#B0B0B0',
    textTertiary: '#808080',
    primary: '#4DB6AC',
    primaryDark: '#26A69A',
    primaryLight: '#80CBC4',
    accent: '#64B5F6',
    accentLight: '#90CAF9',
    success: '#66BB6A',
    successLight: '#1B5E20',
    danger: '#EF5350',
    error: '#EF5350',
    warning: '#FFA726',
    warningLight: '#E65100',
    info: '#42A5F5',
    income: '#66BB6A',
    expense: '#EF5350',
    transfer: '#42A5F5',
    border: '#2C2C2C',
    shadow: '#000000',
    overlay: 'rgba(0, 0, 0, 0.7)',
    modalBackground: '#1E1E1E',
    inputBackground: '#2C2C2C',
    placeholder: '#808080',
    disabled: '#424242',
    divider: '#2C2C2C',
  },
};

// ============= CORES LEGADAS (para compatibilidade) =============
// @deprecated - Use theme.colors.* via useTheme() hook
export const Colors = {
  primary: '#0fc473',
  primaryDark: '#00695C',
  primaryLight: '#4DB6AC',
  accent: '#1976D2',
  accentLight: '#64B5F6',
  success: '#4CAF50',
  error: '#F44336',
  warning: '#FF9800',
  info: '#2196F3',
  black: '#212121',
  darkGray: '#424242',
  gray: '#757575',
  lightGray: '#BDBDBD',
  veryLightGray: '#E0E0E0',
  background: '#F5F5F5',
  backgroundLight: '#FAFAFA',
  white: '#FFFFFF',
  income: '#4CAF50',
  expense: '#F44336',
  transfer: '#2196F3',
  overlay: 'rgba(0,0,0,0.5)',
};
