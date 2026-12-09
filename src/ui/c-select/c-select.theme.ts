import { defineThemes } from '../theme/theme.models';
import { appThemes } from '../theme/themes';

const sizes = {
  small: {
    height: '30px',
    fontSize: '12.5px',
  },
  medium: {
    height: '36px',
    fontSize: '14px',
  },
  large: {
    height: '42px',
    fontSize: '15px',
  },
};

export const { useTheme } = defineThemes({
  dark: {
    sizes,

    backgroundColor: '#0d111a',
    borderColor: '#242d3d',
    dropdownShadow: 'rgba(0, 0, 0, 0.55) 0px 10px 28px',

    option: {
      hover: {
        backgroundColor: '#1c2333',
      },
      active: {
        textColor: appThemes.dark.primary.color,
      },
    },

    focus: {
      backgroundColor: '#111827',
    },
  },
  light: {
    sizes,

    backgroundColor: '#ffffff',
    borderColor: '#cbd5e1',
    dropdownShadow: 'rgba(15, 23, 42, 0.12) 0px 10px 28px',

    option: {
      hover: {
        backgroundColor: '#f1f5f9',
      },
      active: {
        textColor: appThemes.light.primary.color,
      },
    },

    focus: {
      backgroundColor: '#ffffff',
    },
  },
});
