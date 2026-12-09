import { defineThemes } from '../theme/theme.models';

export const { useTheme } = defineThemes({
  dark: {
    backgroundColor: '#0d111a',
    borderColor: '#242d3d',

    focus: {
      backgroundColor: '#111827',
    },
  },
  light: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd5e1',

    focus: {
      backgroundColor: '#ffffff',
    },
  },
});
