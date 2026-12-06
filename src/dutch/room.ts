/**
 * Live coaching: the server side of one "room".
 *
 * A coach creates a room and gets two things: a room id (goes into the invite
 * link he sends) and a secret key (stays with him; it opens the dashboard). A
 * learner who opens the invite and agrees sends her progress to the room after
 * each lesson. Anyone with the invite can WRITE their own progress; only the key
 * can READ. A learner proves it is her with a token only her browser has, so no
 * one else can overwrite or delete her data — and she can delete it herself.
 *
 * This module is pure (no Cloudflare APIs) so it runs in the Worker's Durable
 * Object and in unit tests alike. Stored per room: the coach's display name,
 * a hash of the key, and per learner a hash of her token, the name she chose,
 * timestamps and her latest progress code. Nothing else.
 */

export const ROOM_LIMITS = {
  /** A fully-used save is ~47k characters as a transfer code. */
  codeChars: 120_000,
  name: 40,
  label: 40,
  learners: 50,
  /** Ignore sends closer together than this (double-taps, retries). */
  minIntervalMs: 3_000,
};

export const ROOM_ID = /^[a-z0-9]{10,24}$/;
const LEARNER_ID = /^[a-z0-9]{8,32}$/;
/** Keys and tokens. Generated ones are lowercase; a hand-made owner key may use more. */
export const SECRET = /^[A-Za-z0-9_-]{16,128}$/;

/** The subset of Durable Object storage the room needs. */
export interface RoomStore {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<unknown>;
  list<T>(options: { prefix: string }): Promise<Map<string, T>>;
  deleteAll(): Promise<void>;
}

interface Meta {
  keyHash: string;
  label: string;
  created: number;
}

interface LearnerRecord {
  tokenHash: string;
  name: string;
  firstSent: number;
  sentAt: number;
  sends: number;
  code: string;
}

/** What the coach's dashboard receives per learner. */
export interface LearnerReport {
  learner: string;
  name: string;
  firstSent: number;
  sentAt: number;
  sends: number;
  code: string;
}

export type RoomOp =
  | { op: "init"; keyHash: string; label: string }
  | { op: "info" }
  | { op: "report"; learner: string; token: string; name: string; code: string }
  | { op: "list"; key: string; codes?: boolean }
  | { op: "get"; key: string; learner: string }
  | { op: "ensure"; keyHash: string }
  | { op: "forget"; learner: string; token?: string; key?: string }
  | { op: "close"; key: string };

export interface RoomResult {
  status: number;
  body: Record<string, unknown>;
}

/** Turns an incoming code into a clean, re-encoded one; throws if it is not a save. */
export type Canonicalise = (code: string) => Promise<string>;

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** A random id from an unambiguous alphabet (no 0/o, 1/l/i). */
export function randomId(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const cleanText = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "";

const fail = (status: number, error: string): RoomResult => ({ status, body: { error } });

export interface RoomOptions {
  /** The app-wide opt-in room holds many more learners than a coach's room. */
  maxLearners?: number;
}

export async function handleRoom(
  op: RoomOp,
  store: RoomStore,
  now: number,
  canonical: Canonicalise,
  options: RoomOptions = {},
): Promise<RoomResult> {
  const meta = await store.get<Meta>("meta");
  const maxLearners = options.maxLearners ?? ROOM_LIMITS.learners;

  // The opt-in room has no creator: its key comes from the server's settings.
  // `ensure` creates it, or follows the owner when the key is changed.
  if (op.op === "ensure") {
    if (!/^[0-9a-f]{64}$/.test(op.keyHash)) return fail(400, "bad-key");
    if (meta?.keyHash !== op.keyHash) {
      await store.put("meta", { keyHash: op.keyHash, label: meta?.label ?? "", created: meta?.created ?? now } satisfies Meta);
    }
    return { status: 200, body: { ok: true } };
  }

  if (op.op === "init") {
    if (meta) return fail(409, "exists");
    if (!/^[0-9a-f]{64}$/.test(op.keyHash)) return fail(400, "bad-key");
    await store.put("meta", { keyHash: op.keyHash, label: cleanText(op.label, ROOM_LIMITS.label), created: now } satisfies Meta);
    return { status: 201, body: { ok: true } };
  }

  if (!meta) return fail(404, "no-room");
  const isCoach = async (key: unknown) => typeof key === "string" && SECRET.test(key) && (await sha256Hex(key)) === meta.keyHash;

  switch (op.op) {
    case "info":
      return { status: 200, body: { label: meta.label } };

    case "report": {
      if (typeof op.learner !== "string" || !LEARNER_ID.test(op.learner)) return fail(400, "bad-learner");
      if (typeof op.token !== "string" || !SECRET.test(op.token)) return fail(400, "bad-token");
      if (typeof op.code !== "string" || op.code.length > ROOM_LIMITS.codeChars) return fail(413, "too-large");

      const key = `l:${op.learner}`;
      const existing = await store.get<LearnerRecord>(key);
      const tokenHash = await sha256Hex(op.token);
      if (existing && existing.tokenHash !== tokenHash) return fail(403, "not-yours");
      if (existing && now - existing.sentAt < ROOM_LIMITS.minIntervalMs) {
        return { status: 200, body: { ok: true, sentAt: existing.sentAt, skipped: true } };
      }
      if (!existing) {
        const all = await store.list<LearnerRecord>({ prefix: "l:" });
        if (all.size >= maxLearners) return fail(403, "room-full");
      }

      let code: string;
      try {
        code = await canonical(op.code);
      } catch {
        return fail(400, "not-a-report");
      }
      if (code.length > ROOM_LIMITS.codeChars) return fail(413, "too-large");

      const record: LearnerRecord = {
        tokenHash,
        name: cleanText(op.name, ROOM_LIMITS.name),
        firstSent: existing?.firstSent ?? now,
        sentAt: now,
        sends: (existing?.sends ?? 0) + 1,
        code,
      };
      await store.put(key, record);
      return { status: 200, body: { ok: true, sentAt: now } };
    }

    case "list": {
      if (!(await isCoach(op.key))) return fail(403, "wrong-key");
      const all = await store.list<LearnerRecord>({ prefix: "l:" });
      const learners: LearnerReport[] = [...all.entries()]
        .map(([k, r]) => ({ learner: k.slice(2), name: r.name, firstSent: r.firstSent, sentAt: r.sentAt, sends: r.sends, code: op.codes === false ? "" : r.code }))
        .sort((a, b) => b.sentAt - a.sentAt);
      return { status: 200, body: { label: meta.label, learners } };
    }

    case "get": {
      if (!(await isCoach(op.key))) return fail(403, "wrong-key");
      if (typeof op.learner !== "string" || !LEARNER_ID.test(op.learner)) return fail(400, "bad-learner");
      const record = await store.get<LearnerRecord>(`l:${op.learner}`);
      if (!record) return fail(404, "no-learner");
      return { status: 200, body: { learner: op.learner, name: record.name, sentAt: record.sentAt, sends: record.sends, code: record.code } };
    }

    case "forget": {
      if (typeof op.learner !== "string" || !LEARNER_ID.test(op.learner)) return fail(400, "bad-learner");
      const key = `l:${op.learner}`;
      const existing = await store.get<LearnerRecord>(key);
      if (!existing) return { status: 200, body: { ok: true } };
      const ownToken = typeof op.token === "string" && SECRET.test(op.token) && (await sha256Hex(op.token)) === existing.tokenHash;
      if (!ownToken && !(await isCoach(op.key))) return fail(403, "not-yours");
      await store.delete(key);
      return { status: 200, body: { ok: true } };
    }

    case "close": {
      if (!(await isCoach(op.key))) return fail(403, "wrong-key");
      await store.deleteAll();
      return { status: 200, body: { ok: true } };
    }
  }
}
