// Small fetch wrapper: JSON in and out, errors carry the HTTP status.
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(status: number, code?: string) {
    super(code ?? `HTTP ${status}`);
    this.status = status;
    this.code = code;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export async function api<T = unknown>(
  path: string,
  { method = 'GET', body }: { method?: 'GET' | 'POST'; body?: unknown } = {},
): Promise<T> {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  });
  if (res.status === 204) return null as T;
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data: unknown = isJson ? await res.json() : null;
  if (!res.ok) {
    const code = (data as { error?: string } | null)?.error;
    throw new ApiError(res.status, code);
  }
  return data as T;
}

/** Shapes returned by the API (server/app.ts). */
export type ParticipantType = 'cooperativa' | 'emprendimiento';

export interface Participant {
  id: string;
  name: string;
  type: ParticipantType;
}

export interface AdminParticipant extends Participant {
  active: boolean;
  hasVotes: boolean;
}

export interface MyVote {
  participantId: string;
  score: number;
}

export interface RankedRow {
  id: string;
  name: string;
  type: ParticipantType;
  votes: number;
  avg: number | null;
  bayes: number | null;
  dist: number[];
  position: number | null;
}

export interface RankingResponse {
  m: number;
  globalAvg: number;
  totalVotes: number;
  participantsWithVotes: number;
  voters: number;
  ranking: RankedRow[];
}

export interface VoteItem {
  id: string;
  createdAt: string;
  score: number;
  participantId: string;
  participantName: string;
  type: ParticipantType;
  voter: string;
}

export interface VotesResponse {
  total: number;
  limit: number;
  offset: number;
  items: VoteItem[];
}

/** Gets an element that the page markup guarantees; fails loudly if the markup changed. */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}
