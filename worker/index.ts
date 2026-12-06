/**
 * The site's only server code: a tiny API for live coaching.
 *
 * Everything else is the static site in ./out, served straight from Cloudflare's
 * asset store (wrangler.jsonc routes only /api/* through this Worker). Each
 * coaching room is a Durable Object with its own built-in storage, which is on
 * Cloudflare's free plan and needs no database to be set up by hand.
 *
 *   POST   /api/rooms                         create a room  -> { room, key }
 *   GET    /api/rooms/:room                   invite check   -> { label }
 *   POST   /api/rooms/:room/reports           learner sends  { learner, token, name, code }
 *   GET    /api/rooms/:room/reports           coach reads    (Authorization: Bearer <key>)
 *   DELETE /api/rooms/:room/learners/:id      learner (X-Learner-Token) or coach removes data
 *   DELETE /api/rooms/:room                   coach closes the room, deleting everything
 *
 * App-wide opt-in ("help improve the app"), anonymous. Only active once the
 * owner has set the OWNER_KEY secret in Cloudflare; until then nobody is asked.
 *
 *   GET    /api/improve                       -> { enabled }
 *   POST   /api/improve/reports               learner sends  { learner, token, code }
 *   GET    /api/improve/reports               owner lists    (Authorization: Bearer <OWNER_KEY>)
 *   GET    /api/improve/learners/:id          owner reads one report
 *   DELETE /api/improve/learners/:id          learner (X-Learner-Token) or owner removes data
 */
import { canonicalTransfer } from "../src/dutch/backup";
import { handleRoom, randomId, ROOM_ID, ROOM_LIMITS, SECRET, sha256Hex, type RoomOp, type RoomStore } from "../src/dutch/room";

interface DurableObjectStub {
  fetch(input: string, init?: RequestInit): Promise<Response>;
}
interface DurableObjectNamespace {
  idFromName(name: string): unknown;
  get(id: unknown): DurableObjectStub;
}
interface DurableObjectState {
  storage: RoomStore;
  blockConcurrencyWhile<T>(fn: () => Promise<T>): Promise<T>;
}
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  ROOMS: DurableObjectNamespace;
  /** Secret set by the owner in Cloudflare; turns the app-wide opt-in on. */
  OWNER_KEY?: string;
}

/** Name of the opt-in room. Has a hyphen, so no coach room id can ever match it. */
const IMPROVE_ROOM = "app-improve";
const IMPROVE_MAX_LEARNERS = 5_000;

interface Envelope {
  op: RoomOp;
  ensureKeyHash?: string;
  maxLearners?: number;
}

const MAX_BODY = ROOM_LIMITS.codeChars + 4_000;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY) return null;
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const bearer = (request: Request) => request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";

function room(env: Env, id: string, op: RoomOp, extra: Omit<Envelope, "op"> = {}): Promise<Response> {
  const stub = env.ROOMS.get(env.ROOMS.idFromName(id));
  return stub.fetch("https://room/op", { method: "POST", body: JSON.stringify({ op, ...extra } satisfies Envelope) });
}

const ownerKey = (env: Env) => (env.OWNER_KEY && SECRET.test(env.OWNER_KEY) ? env.OWNER_KEY : null);

async function improve(request: Request, env: Env, parts: string[]): Promise<Response> {
  const key = ownerKey(env);
  if (parts.length === 2 && request.method === "GET") return json(200, { enabled: key !== null });
  if (!key) return json(404, { error: "disabled" });

  const extra = { ensureKeyHash: await sha256Hex(key), maxLearners: IMPROVE_MAX_LEARNERS };
  const asOwner = bearer(request);

  if (parts.length === 3 && parts[2] === "reports") {
    if (request.method === "GET") return room(env, IMPROVE_ROOM, { op: "list", key: asOwner, codes: false }, extra);
    if (request.method === "POST") {
      const body = await readJson(request);
      if (!body) return json(413, { error: "too-large" });
      // Anonymous by design: any name sent along is dropped.
      const op: RoomOp = { op: "report", learner: String(body.learner ?? ""), token: String(body.token ?? ""), name: "", code: String(body.code ?? "") };
      return room(env, IMPROVE_ROOM, op, extra);
    }
  }

  if (parts.length === 4 && parts[2] === "learners") {
    if (request.method === "GET") return room(env, IMPROVE_ROOM, { op: "get", key: asOwner, learner: parts[3] }, extra);
    if (request.method === "DELETE") {
      const op: RoomOp = { op: "forget", learner: parts[3], token: request.headers.get("x-learner-token") ?? undefined, key: asOwner || undefined };
      return room(env, IMPROVE_ROOM, op, extra);
    }
  }
  return json(404, { error: "not-found" });
}

async function api(request: Request, env: Env, url: URL): Promise<Response> {
  // Browsers send Origin on cross-site writes; only this site may write.
  const origin = request.headers.get("origin");
  if (request.method !== "GET" && origin && origin !== url.origin) return json(403, { error: "cross-origin" });

  const parts = url.pathname.split("/").filter(Boolean); // ["api", "rooms", ...]
  if (parts[1] === "improve") return improve(request, env, parts);
  if (parts[1] !== "rooms") return json(404, { error: "not-found" });

  if (parts.length === 2 && request.method === "POST") {
    const body = (await readJson(request)) ?? {};
    for (let attempt = 0; attempt < 3; attempt++) {
      const id = randomId(12);
      const key = randomId(32);
      const res = await room(env, id, { op: "init", keyHash: await sha256Hex(key), label: String(body.label ?? "") });
      if (res.status === 201) return json(201, { room: id, key });
    }
    return json(500, { error: "try-again" });
  }

  const id = parts[2] ?? "";
  if (!ROOM_ID.test(id)) return json(404, { error: "no-room" });

  if (parts.length === 3 && request.method === "GET") return room(env, id, { op: "info" });
  if (parts.length === 3 && request.method === "DELETE") return room(env, id, { op: "close", key: bearer(request) });

  if (parts.length === 4 && parts[3] === "reports") {
    if (request.method === "GET") return room(env, id, { op: "list", key: bearer(request) });
    if (request.method === "POST") {
      const body = await readJson(request);
      if (!body) return json(413, { error: "too-large" });
      return room(env, id, {
        op: "report",
        learner: String(body.learner ?? ""),
        token: String(body.token ?? ""),
        name: String(body.name ?? ""),
        code: String(body.code ?? ""),
      });
    }
  }

  if (parts.length === 5 && parts[3] === "learners" && request.method === "DELETE") {
    return room(env, id, {
      op: "forget",
      learner: parts[4],
      token: request.headers.get("x-learner-token") ?? undefined,
      key: bearer(request) || undefined,
    });
  }

  return json(404, { error: "not-found" });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await api(request, env, url);
      } catch {
        return json(500, { error: "server" });
      }
    }
    return env.ASSETS.fetch(request);
  },
};

/** One coaching room, with its own private storage. */
export class CoachRoom {
  constructor(private state: DurableObjectState) {}

  async fetch(request: Request): Promise<Response> {
    // Only the Worker above can reach a room, so the envelope is trusted.
    const { op, ensureKeyHash, maxLearners } = (await request.json()) as Envelope;
    const now = Date.now();
    if (ensureKeyHash) await handleRoom({ op: "ensure", keyHash: ensureKeyHash }, this.state.storage, now, canonicalTransfer);
    const result = await handleRoom(op, this.state.storage, now, canonicalTransfer, { maxLearners });
    return json(result.status, result.body);
  }
}
