import { z } from 'zod';
import type { RsvpFieldErrors, RsvpInput } from './types';

/** Shared by the form (instant feedback) and the Server Actions (the real check). */
export const RSVP_LIMITS = { dietary: 200, note: 500, name: 60 } as const;

export function rsvpInputSchema({
  maxPartySize,
  needsName,
}: {
  maxPartySize: number;
  needsName: boolean;
}) {
  return z
    .object({
      status: z.enum(['yes', 'no', 'maybe'], { error: 'Pick an answer' }),
      partySize: z.number().int().min(0).max(maxPartySize, `Up to ${maxPartySize} on this invite`),
      dietary: z
        .string()
        .trim()
        .max(RSVP_LIMITS.dietary, `Keep it under ${RSVP_LIMITS.dietary} characters`)
        .default(''),
      note: z
        .string()
        .trim()
        .max(RSVP_LIMITS.note, `Keep it under ${RSVP_LIMITS.note} characters`)
        .default(''),
      name: z
        .string()
        .trim()
        .max(RSVP_LIMITS.name, `Keep it under ${RSVP_LIMITS.name} characters`)
        .default(''),
    })
    .superRefine((value, ctx) => {
      if (value.status !== 'no' && value.partySize < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['partySize'],
          message: 'How many of you are coming?',
        });
      }
      if (needsName && !value.name) {
        ctx.addIssue({
          code: 'custom',
          path: ['name'],
          message: 'Add your name so the hosts know',
        });
      }
    })
    .transform((value): RsvpInput => ({
      ...value,
      partySize: value.status === 'no' ? 0 : value.partySize,
      name: needsName ? value.name : '',
    }));
}

export function fieldErrors(error: z.ZodError): RsvpFieldErrors {
  const errors: RsvpFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as keyof RsvpFieldErrors | undefined;
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}
