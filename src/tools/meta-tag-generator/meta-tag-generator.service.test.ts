import { describe, expect, it } from 'vitest';
import { generateMetaTags } from './meta-tag-generator.service';
import { musicSong } from './og-schemas/musicSong';

describe('meta-tag-generator', () => {
  it('generates valid HTML5, Open Graph (content=), and Twitter meta tags', () => {
    const output = generateMetaTags({
      'type': 'website',
      'title': 'DGTools',
      'description': 'Developer utilities',
      'url': 'https://example.com',
      'image': 'https://example.com/og.png',
      'image:alt': 'Preview banner',
      'image:width': '1200',
      'image:height': '630',
      'twitter:card': 'summary_large_image',
      'twitter:site': '@exploretools',
      'twitter:creator': '@author',
    });

    expect(output).not.toContain('value="');
    expect(output).toContain('<title>DGTools</title>');
    expect(output).toContain('<meta name="description" content="Developer utilities" />');
    expect(output).toContain('<meta property="og:type" content="website" />');
    expect(output).toContain('<meta property="og:title" content="DGTools" />');
    expect(output).toContain('<meta property="og:description" content="Developer utilities" />');
    expect(output).toContain('<meta property="og:url" content="https://example.com" />');
    expect(output).toContain('<meta property="og:image" content="https://example.com/og.png" />');
    expect(output).toContain('<meta property="og:image:alt" content="Preview banner" />');
    expect(output).toContain('<meta property="og:image:width" content="1200" />');
    expect(output).toContain('<meta property="og:image:height" content="630" />');
    expect(output).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(output).toContain('<meta name="twitter:site" content="@exploretools" />');
    expect(output).toContain('<meta name="twitter:creator" content="@author" />');
    expect(output).toContain('<meta name="twitter:title" content="DGTools" />');
    expect(output).toContain('<meta name="twitter:description" content="Developer utilities" />');
    expect(output).toContain('<meta name="twitter:image" content="https://example.com/og.png" />');
    expect(output).toContain('<meta name="twitter:image:alt" content="Preview banner" />');
  });

  it('escapes HTML special characters in title and attribute values to prevent tag/attribute injection', () => {
    const output = generateMetaTags({
      type: 'website',
      title: 'A & B </title><script>alert("xss")</script>',
      description: 'Quote "breakout" & <img src=x onerror=alert(1)>',
    });

    expect(output).toContain('<title>A &amp; B &lt;/title&gt;&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;</title>');
    expect(output).toContain(
      '<meta name="description" content="Quote &quot;breakout&quot; &amp; &lt;img src=x onerror=alert(1)&gt;" />',
    );
    expect(output).not.toContain('<script>');
    expect(output).not.toContain('<img');
  });

  it('serializes multi-value Open Graph properties and uses music:album:disc', () => {
    const discElement = musicSong.elements.find(el => el.label === 'Disc');
    expect(discElement?.key).toBe('music:album:disc');

    const output = generateMetaTags({
      'type': 'music.song',
      'music:album:disc': '1',
      'music:musician': ['Artist One', '', 'Artist Two'],
    });

    expect(output).toContain('<meta property="og:type" content="music.song" />');
    expect(output).toContain('<meta property="music:album:disc" content="1" />');
    expect(output).toContain('<meta property="music:musician" content="Artist One" />');
    expect(output).toContain('<meta property="music:musician" content="Artist Two" />');
  });
});
