// Participant rules shared by the seed and the admin API.
export const PARTICIPANT_TYPES = ['cooperativa', 'emprendimiento'] as const;
export type ParticipantType = (typeof PARTICIPANT_TYPES)[number];

export const NAME_MAX = 120; // same limit as the check in db/migrations/001_init.sql

export function isParticipantType(value: unknown): value is ParticipantType {
  return PARTICIPANT_TYPES.includes(value as ParticipantType);
}

/** Collapses spaces and returns null when the name cannot be shown or stored. */
export function cleanName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!/[\p{L}\p{N}]/u.test(name) || name.length > NAME_MAX || /\p{C}/u.test(name)) return null;
  return name;
}

/** Key to compare names without caring about case. */
export function nameKey(name: string): string {
  return name.normalize('NFC').toLocaleLowerCase('es');
}
