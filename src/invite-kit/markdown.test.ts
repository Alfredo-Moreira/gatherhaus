import { describe, expect, it } from 'vitest';
import { renderDescription } from './markdown';

describe('renderDescription', () => {
  it('makes paragraphs, line breaks, bold and italics', () => {
    expect(renderDescription('One **two** *three*\nfour\n\nFive')).toBe(
      '<p>One <strong>two</strong> <em>three</em><br>four</p><p>Five</p>',
    );
  });

  it('escapes everything else', () => {
    expect(renderDescription('<img src=x onerror="alert(1)"> & \'q\'')).toBe(
      '<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;q&#39;</p>',
    );
  });

  it('is empty for an empty description', () => {
    expect(renderDescription('  \n ')).toBe('');
  });
});
