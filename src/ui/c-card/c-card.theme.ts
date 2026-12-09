import { defineThemes } from '../theme/theme.models';

export const { useTheme } = defineThemes({
  dark: {
    backgroundColor: '#161b26',
    borderColor: '#242d3d',
    shadow: '0 8px 24px -12px rgba(0, 0, 0, 0.5)',
  },
  light: {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    shadow: '0 4px 16px -8px rgba(15, 23, 42, 0.08)',
  },
});
