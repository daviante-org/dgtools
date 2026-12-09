export interface ToolGuideExample {
  input: string
  output: string
}

export interface ToolGuide {
  summary: string
  steps: string[]
  tips?: string[]
  example?: ToolGuideExample
}

type ToolGuideMap = Record<string, ToolGuide>;

let cachedGuides: ToolGuideMap | null = null;
let loadingPromise: Promise<ToolGuideMap> | null = null;

/**
 * Lazy-loads the JSON guide catalog once and caches it in memory.
 * Keeps initial landing bundle lean while supporting instant lookups across all tools.
 */
export async function loadToolGuides(): Promise<ToolGuideMap> {
  if (cachedGuides) {
    return cachedGuides;
  }
  if (!loadingPromise) {
    loadingPromise = import('./tool-guides.json').then((mod) => {
      cachedGuides = (mod.default ?? mod) as ToolGuideMap;
      return cachedGuides;
    });
  }
  return loadingPromise;
}

export async function getToolGuide(toolPath: string): Promise<ToolGuide | null> {
  const normalized = toolPath.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  const guides = await loadToolGuides();
  return guides[normalized] ?? null;
}
