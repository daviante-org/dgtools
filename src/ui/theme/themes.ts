import { defineThemes } from './theme.models';

export const { themes: appThemes, useTheme: useAppTheme } = defineThemes({
  light: {
    background: '#f8fafc',
    text: {
      baseColor: '#0f172a',
      mutedColor: '#64748b',
    },
    default: {
      color: 'rgba(46, 51, 56, 0.05)',
      colorHover: 'rgba(46, 51, 56, 0.09)',
      colorPressed: 'rgba(46, 51, 56, 0.22)',
    },
    primary: {
      color: '#2563eb',
      colorHover: '#3b82f6',
      colorPressed: '#1d4ed8',
      colorFaded: '#58a6ff26',
    },
    warning: {
      color: '#f59e0b',
      colorHover: '#f59e0b',
      colorPressed: '#f59e0b',
      colorFaded: '#f59e0b2f',
    },
    success: {
      color: '#2da44e',
      colorHover: '#3fb950',
      colorPressed: '#1a7f37',
      colorFaded: '#2da44e26',
    },
    error: {
      color: '#cf222e',
      colorHover: '#ff7b72',
      colorPressed: '#a40e26',
      colorFaded: '#ff7b7226',
    },
  },
  dark: {
    background: '#0b0f17',
    text: {
      baseColor: '#e2e8f0',
      mutedColor: '#8b949e',
    },
    default: {
      color: 'rgba(139, 148, 158, 0.12)',
      colorHover: 'rgba(139, 148, 158, 0.20)',
      colorPressed: 'rgba(139, 148, 158, 0.30)',
    },
    primary: {
      color: '#58a6ff',
      colorHover: '#79c0ff',
      colorPressed: '#388bfd',
      colorFaded: '#58a6ff29',
    },
    warning: {
      color: '#f59e0b',
      colorHover: '#f59e0b',
      colorPressed: '#f59e0b',
      colorFaded: '#f59e0b2f',
    },
    success: {
      color: '#7ee787',
      colorHover: '#aff5b4',
      colorPressed: '#56d364',
      colorFaded: '#7ee78726',
    },
    error: {
      color: '#ff7b72',
      colorHover: '#ffa198',
      colorPressed: '#f85149',
      colorFaded: '#ff7b7229',
    },
  },
});
