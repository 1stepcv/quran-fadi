// Islamic-inspired color theme for Quran Mind Map
export const theme = {
  colors: {
    // Primary colors
    primary: '#0D6B4B',      // Deep emerald green (Islamic green)
    primaryLight: '#1A9972', // Lighter green
    primaryDark: '#084D36',  // Darker green
    
    // Secondary colors
    secondary: '#D4AF37',    // Gold accent
    secondaryLight: '#E5C76B',
    secondaryDark: '#B8942F',
    
    // Background colors
    background: '#F5F5F0',   // Warm off-white
    surface: '#FFFFFF',
    card: '#FAFAF7',
    
    // Text colors
    text: '#1A1A1A',
    textSecondary: '#5A5A5A',
    textLight: '#8A8A8A',
    textOnPrimary: '#FFFFFF',
    
    // Arabic text
    arabicText: '#2C2C2C',
    verseText: '#1A1A1A',
    
    // Mind map colors
    rootNode: '#0D6B4B',
    derivativeNode: '#1A9972',
    verseNode: '#D4AF37',
    nodeBorder: '#084D36',
    lineColor: '#AAAAAA',
    
    // Status colors
    success: '#4CAF50',
    warning: '#FFC107',
    error: '#F44336',
    
    // Overlay
    overlay: 'rgba(0, 0, 0, 0.5)',
  },
  
  fonts: {
    arabic: 'Amiri_400Regular',
    arabicBold: 'Amiri_700Bold',
    regular: 'System',
    medium: 'System',
    bold: 'System',
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 16,
    xl: 24,
    full: 9999,
  },
  
  shadows: {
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
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 4,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 8,
    },
  },
};

export type Theme = typeof theme;
