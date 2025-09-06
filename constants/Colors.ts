export const Colors = {
  // Background Colors
  background: {
    primary: '#000000',
    secondary: '#1C1C1E',
    tertiary: '#2C2C2E',
  },
  
  // Text Colors
  text: {
    primary: '#FFFFFF',
    secondary: '#8E8E93',
    tertiary: '#48484A',
  },
  
  // Trading Colors
  trading: {
    bid: '#00C087',  // Green for buy/bid
    ask: '#FF3B30',  // Red for sell/ask
    spread: '#8E8E93', // Gray for spread
  },
  
  // Status Colors
  status: {
    success: '#00C087',
    warning: '#FF9500',
    error: '#FF3B30',
  },
  
  // UI Elements
  ui: {
    border: '#2C2C2E',
    separator: '#38383A',
    highlight: '#007AFF',
  }
} as const;

export type ThemeColors = typeof Colors;