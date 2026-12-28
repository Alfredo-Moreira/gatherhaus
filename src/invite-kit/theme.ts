import { z } from 'zod';

// Theme manifests and knobs. The host's event form is generated from `knobs`, and saved
// `theme_knobs` are validated with the same schemas. docs/themes/theme-system.md#manifest

type KnobBase<T> = { label: string; default: T; schema: z.ZodType<T> };

export type ColorKnob = { type: 'color' } & KnobBase<string>;
export type ToggleKnob = { type: 'toggle' } & KnobBase<boolean>;
export type ChoiceKnob<O extends string = string> = {
  type: 'choice';
  options: readonly O[];
} & KnobBase<O>;
export type TextKnob = { type: 'text'; max: number } & KnobBase<string>;
export type NumberKnob = { type: 'number'; min: number; max: number } & KnobBase<number | null>;
export type Knob = ColorKnob | ToggleKnob | ChoiceKnob | TextKnob | NumberKnob;

const HEX = /^#[0-9a-f]{6}$/i;

export const knob = {
  color: ({ label, default: value }: { label: string; default: string }): ColorKnob => ({
    type: 'color',
    label,
    default: value,
    schema: z.string().regex(HEX),
  }),
  toggle: ({ label, default: value }: { label: string; default: boolean }): ToggleKnob => ({
    type: 'toggle',
    label,
    default: value,
    schema: z.boolean(),
  }),
  choice: <const O extends string>({
    label,
    options,
    default: value,
  }: {
    label: string;
    options: readonly [O, ...O[]];
    default: NoInfer<O>;
  }): ChoiceKnob<O> => ({
    type: 'choice',
    label,
    options,
    default: value,
    schema: z.enum(options as readonly [O, ...O[]]) as unknown as z.ZodType<O>,
  }),
  text: ({
    label,
    max,
    default: value,
  }: {
    label: string;
    max: number;
    default: string;
  }): TextKnob => ({
    type: 'text',
    label,
    max,
    default: value,
    schema: z.string().trim().max(max),
  }),
  /** Optional numbers (an age, a count) use `null` for "not set". */
  number: ({
    label,
    min,
    max,
    default: value,
  }: {
    label: string;
    min: number;
    max: number;
    default: number | null;
  }): NumberKnob => ({
    type: 'number',
    label,
    min,
    max,
    default: value,
    schema: z.number().int().min(min).max(max).nullable(),
  }),
};

export type ThemeManifest<K extends Record<string, Knob> = Record<string, Knob>> = {
  slug: string;
  name: string;
  description: string;
  occasions: string[];
  /** draft: previews and the gallery only. stable: usable on events. retired: existing events only. */
  status: 'draft' | 'stable' | 'retired';
  version: number;
  /** `bg` paints the page behind the theme (and overscroll). `accent` lights the host's windows. */
  palette: { bg: string; fg: string; accent: string; muted: string };
  knobs: K;
  /** The page color behind the theme when a knob changes it. Defaults to `palette.bg`. */
  pageColor?(knobs: KnobValues<K>): string;
  audio: { src: string; title: string } | null;
  coverPhoto: 'required' | 'optional' | 'unused';
  /** Sample content for previews, so a birthday theme previews with a birthday. */
  sample: {
    title: string;
    hostLine: string;
    description: string;
    /** Knob values for previews, on top of the defaults (a name for the birthday, say). */
    knobs?: Partial<KnobValues<K>>;
  };
};

export function defineTheme<const K extends Record<string, Knob>>(
  manifest: ThemeManifest<K>,
): ThemeManifest<K> {
  return manifest;
}

export type KnobValues<K extends Record<string, Knob>> = { [P in keyof K]: K[P]['default'] };

/** Saved knobs → values the theme can trust. Unknown keys are dropped, bad values use defaults. */
export function parseKnobs<K extends Record<string, Knob>>(knobs: K, raw: unknown): KnobValues<K> {
  const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const values: Record<string, unknown> = {};
  for (const [key, spec] of Object.entries(knobs)) {
    const parsed = spec.schema.safeParse(input[key]);
    values[key] = parsed.success ? parsed.data : spec.default;
  }
  return values as KnobValues<K>;
}
