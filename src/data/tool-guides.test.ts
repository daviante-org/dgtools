import { describe, expect, it } from 'vitest';
import guides from './tool-guides.json';
import { getToolGuide } from './tool-guides';
import { tools } from '@/tools';

describe('tool-guides.json coverage', () => {
  it('provides a valid guide for every registered tool', () => {
    const guideMap = guides as Record<string, { summary?: string; steps?: string[] }>;
    const missing: string[] = [];

    for (const tool of tools) {
      const entry = guideMap[tool.path];
      if (!entry || !entry.summary?.trim() || !Array.isArray(entry.steps) || entry.steps.length === 0) {
        missing.push(tool.path);
      }
    }

    expect(missing).toEqual([]);
  });

  it('normalizes tool paths on lookup', async () => {
    const guide = await getToolGuide('/jwt-parser/?tab=1');
    expect(guide).not.toBeNull();
    expect(guide?.steps.length).toBeGreaterThan(0);
  });
});
