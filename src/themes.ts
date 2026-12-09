import type { GlobalThemeOverrides } from 'naive-ui';

export const lightThemeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: '#2563ebFF',
    primaryColorHover: '#3b82f6FF',
    primaryColorPressed: '#1d4ed8FF',
    primaryColorSuppl: '#8b5cf6FF',
    borderRadius: '8px',
    borderRadiusSmall: '6px',
    fontFamily: '\'Inter\', -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, sans-serif',
    fontFamilyMono: '\'JetBrains Mono\', \'Cascadia Code\', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    textColorBase: '#0f172a',
    textColor1: '#0f172a',
    textColor2: '#334155',
    textColor3: '#64748b',
    borderColor: '#e2e8f0',
  },

  Menu: {
    itemHeight: '34px',
    borderRadius: '8px',
  },

  Layout: {
    color: '#f8fafc',
    siderColor: '#ffffff',
    siderBorderColor: '#e2e8f0',
  },

  Scrollbar: {
    width: '4px',
    height: '4px',
    borderRadius: '999px',
  },

  Card: {
    color: '#ffffff',
    borderColor: '#e2e8f0',
    borderRadius: '12px',
  },

  Input: {
    heightSmall: '30px',
    heightMedium: '36px',
    heightLarge: '42px',
    borderRadius: '8px',
    color: '#ffffff',
    colorFocus: '#ffffff',
    border: '1px solid #cbd5e1',
    borderHover: '1px solid #2563eb',
    borderFocus: '1px solid #2563eb',
    boxShadowFocus: '0 0 0 3px rgba(37, 99, 235, 0.14)',
    textColor: '#0f172a',
    placeholderColor: '#64748b',
  },

  InputNumber: {
    peers: {
      Input: {
        heightSmall: '30px',
        heightMedium: '36px',
        heightLarge: '42px',
        borderRadius: '8px',
        color: '#ffffff',
        colorFocus: '#ffffff',
        border: '1px solid #cbd5e1',
        borderHover: '1px solid #2563eb',
        borderFocus: '1px solid #2563eb',
        boxShadowFocus: '0 0 0 3px rgba(37, 99, 235, 0.14)',
      },
    },
  },

  Switch: {
    railColor: '#cbd5e1',
    railColorActive: '#2563eb',
  },

  Slider: {
    railHeight: '2px',
    handleSize: '10px',
    railColor: '#e2e8f0',
    railColorHover: '#cbd5e1',
    fillColor: '#2563eb',
    fillColorHover: '#3b82f6',
    handleColor: '#ffffff',
    handleBoxShadow: '0 0 0 2px #2563eb, 0 1px 4px rgba(15, 23, 42, 0.2)',
    handleBoxShadowHover: '0 0 0 3px rgba(37, 99, 235, 0.35), 0 1px 5px rgba(15, 23, 42, 0.25)',
    handleBoxShadowFocus: '0 0 0 4px rgba(37, 99, 235, 0.3)',
  },

  Checkbox: {
    borderRadius: '5px',
    border: '1px solid #cbd5e1',
    borderChecked: '1px solid #2563eb',
    colorChecked: '#2563eb',
  },

  Form: {
    labelFontSizeLeftMedium: '13px',
    labelFontSizeTopMedium: '13px',
    labelFontWeight: '500',
    labelTextColor: '#334155',
    feedbackHeightMedium: '18px',
  },

  Table: {
    tdColor: '#ffffff',
    thColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    thTextColor: '#475569',
    tdTextColor: '#0f172a',
    borderRadius: '10px',
  },

  AutoComplete: {
    peers: {
      InternalSelectMenu: { height: '500px' },
    },
  },
};

export const darkThemeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: '#58a6ffFF',
    primaryColorHover: '#79c0ffFF',
    primaryColorPressed: '#388bfdFF',
    primaryColorSuppl: '#bc8cffFF',
    borderRadius: '8px',
    borderRadiusSmall: '6px',
    fontFamily: '\'Inter\', -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, sans-serif',
    fontFamilyMono: '\'JetBrains Mono\', \'Cascadia Code\', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    textColorBase: '#cbd5e1',
    textColor1: '#f8fafc',
    textColor2: '#cbd5e1',
    textColor3: '#8b949e',
    borderColor: '#242d3d',
  },

  Notification: {
    color: '#161b26',
  },

  AutoComplete: {
    peers: {
      InternalSelectMenu: { height: '500px', color: '#161b26' },
    },
  },

  Menu: {
    itemHeight: '34px',
    borderRadius: '8px',
  },

  Layout: {
    color: '#0b0f17',
    siderColor: '#111622',
    siderBorderColor: '#242d3d',
  },

  Scrollbar: {
    width: '4px',
    height: '4px',
    borderRadius: '999px',
  },

  Card: {
    color: '#161b26',
    borderColor: '#242d3d',
    borderRadius: '12px',
  },

  Input: {
    heightSmall: '30px',
    heightMedium: '36px',
    heightLarge: '42px',
    borderRadius: '8px',
    color: '#0d111a',
    colorFocus: '#111827',
    border: '1px solid #242d3d',
    borderHover: '1px solid #58a6ff',
    borderFocus: '1px solid #58a6ff',
    boxShadowFocus: '0 0 0 3px rgba(88, 166, 255, 0.18)',
    textColor: '#f8fafc',
    placeholderColor: '#8b949e',
  },

  InputNumber: {
    peers: {
      Input: {
        heightSmall: '30px',
        heightMedium: '36px',
        heightLarge: '42px',
        borderRadius: '8px',
        color: '#0d111a',
        colorFocus: '#111827',
        border: '1px solid #242d3d',
        borderHover: '1px solid #58a6ff',
        borderFocus: '1px solid #58a6ff',
        boxShadowFocus: '0 0 0 3px rgba(88, 166, 255, 0.18)',
      },
    },
  },

  Switch: {
    railColor: '#242d3d',
    railColorActive: '#58a6ff',
  },

  Slider: {
    railHeight: '2px',
    handleSize: '10px',
    railColor: '#242d3d',
    railColorHover: '#334155',
    fillColor: '#58a6ff',
    fillColorHover: '#79c0ff',
    handleColor: '#0b0f17',
    handleBoxShadow: '0 0 0 2px #58a6ff, 0 1px 6px rgba(0, 0, 0, 0.45)',
    handleBoxShadowHover: '0 0 0 3px rgba(88, 166, 255, 0.45), 0 1px 6px rgba(0, 0, 0, 0.5)',
    handleBoxShadowFocus: '0 0 0 4px rgba(88, 166, 255, 0.35)',
  },

  Checkbox: {
    borderRadius: '5px',
    border: '1px solid #334155',
    borderChecked: '1px solid #58a6ff',
    colorChecked: '#58a6ff',
  },

  Form: {
    labelFontSizeLeftMedium: '13px',
    labelFontSizeTopMedium: '13px',
    labelFontWeight: '500',
    labelTextColor: '#cbd5e1',
    feedbackHeightMedium: '18px',
  },

  Table: {
    tdColor: '#161b26',
    thColor: '#111622',
    borderColor: '#242d3d',
    thTextColor: '#8b949e',
    tdTextColor: '#cbd5e1',
    borderRadius: '10px',
  },
};
