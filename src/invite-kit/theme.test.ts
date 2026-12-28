import { describe, expect, it } from 'vitest';
import { knob, parseKnobs } from './theme';

const knobs = {
  color: knob.color({ label: 'Color', default: '#112233' }),
  mode: knob.choice({ label: 'Mode', options: ['a', 'b'], default: 'a' }),
  age: knob.number({ label: 'Age', min: 1, max: 120, default: null }),
  tagline: knob.text({ label: 'Tagline', max: 5, default: 'hi' }),
};

describe('parseKnobs', () => {
  it('keeps valid values, defaults invalid or missing ones, drops unknown keys', () => {
    expect(
      parseKnobs(knobs, {
        color: '#abcdef',
        mode: 'c',
        age: 40,
        tagline: 'far too long',
        other: 1,
      }),
    ).toEqual({
      color: '#abcdef',
      mode: 'a',
      age: 40,
      tagline: 'hi',
    });
    expect(parseKnobs(knobs, null)).toEqual({
      color: '#112233',
      mode: 'a',
      age: null,
      tagline: 'hi',
    });
  });
});
