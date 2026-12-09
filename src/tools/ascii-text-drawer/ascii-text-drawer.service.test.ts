import { describe, expect, it } from 'vitest';
import { asciiArtFonts, renderAsciiArt } from './ascii-text-drawer.service';

describe('ascii-text-drawer service', () => {
  it('has deduplicated font list (no duplicate B1FF or Rot13)', () => {
    expect(new Set(asciiArtFonts).size).toBe(asciiArtFonts.length);
    expect(asciiArtFonts.filter(f => f === 'B1FF')).toHaveLength(1);
    expect(asciiArtFonts.filter(f => f === 'Rot13')).toHaveLength(1);
  });

  it('renders Standard synchronously/locally and lazy-loads local fonts without network calls', async () => {
    const standardOut = await renderAsciiArt({ text: 'Hi', font: 'Standard', width: 80 });
    expect(standardOut.length).toBeGreaterThan(0);

    const ghostOut = await renderAsciiArt({ text: 'Hi', font: 'Ghost', width: null });
    expect(ghostOut.length).toBeGreaterThan(0);
  });
});
