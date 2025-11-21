export type ThemeMode = 'light' | 'dark';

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
    success: string;
    danger: string;
    warning: string;
    income: string;
    expense: string;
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
    success: '#4CAF50',
    danger: '#F44336',
    warning: '#FF9800',
    income: '#4CAF50',
    expense: '#F44336',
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
    success: '#66BB6A',
    danger: '#EF5350',
    warning: '#FFA726',
    income: '#66BB6A',
    expense: '#EF5350',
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
