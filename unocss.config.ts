import {
  defineConfig,
  presetAttributify,
  presetTypography,
  presetUno,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss';

import { presetScrollbar } from 'unocss-preset-scrollbar';

export default defineConfig({
  presets: [presetUno(), presetAttributify({ ignoreAttributes: ['size'] }), presetTypography(), presetScrollbar()],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  theme: {
    colors: {
      primary: '#58a6ff',
      accent: '#bc8cff',
      coral: '#ff7b72',
      mint: '#7ee787',
    },
  },
  shortcuts: {
    'pretty-scrollbar': 'scrollbar scrollbar-rounded scrollbar-w-4px scrollbar-h-4px scrollbar-thumb-color-slate-400/35 scrollbar-track-color-transparent dark:scrollbar-thumb-color-#8b949e/28 dark:scrollbar-track-color-transparent',
    'divider': 'h-1px bg-current op-10',
    'bg-surface': 'bg-#ffffff dark:bg-#161b26',
    'bg-background': 'bg-#f8fafc dark:bg-#0b0f17',
    'border-subtle': 'border-#e2e8f0 dark:border-#242d3d',
  },
});
