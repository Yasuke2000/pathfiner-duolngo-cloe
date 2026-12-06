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
 */
import { canonicalTransfer } from "../src/dutch/backup";
import { handleRoom, randomId, ROOM_ID, ROOM_LIMITS, sha256Hex, type RoomOp, type RoomStore } from "../src/dutch/room";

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

function room(env: Env, id: string, op: RoomOp): Promise<Response> {
  const stub = env.ROOMS.get(env.ROOMS.idFromName(id));
  return stub.fetch("https://room/op", { method: "POST", body: JSON.stringify(op) });
}

async function api(request: Request, env: Env, url: URL): Promise<Response> {
  // Browsers send Origin on cross-site writes; only this site may write.
  const origin = request.headers.get("origin");
  if (request.method !== "GET" && origin && origin !== url.origin) return json(403, { error: "cross-origin" });

  const parts = url.pathname.split("/").filter(Boolean); // ["api", "rooms", ...]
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
    const op = (await request.json()) as RoomOp;
    const result = await handleRoom(op, this.state.storage, Date.now(), canonicalTransfer);
    return json(result.status, result.body);
  }
}
