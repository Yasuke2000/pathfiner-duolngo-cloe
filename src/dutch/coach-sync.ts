/**
 * Live coaching, browser side.
 *
 * Learner: opening an invite link (/dutch?join=<room>) shows what will be shared
 * and asks first. Once she agrees, her progress goes to the coach after every
 * lesson — she can switch that off, send by hand, or stop and have her data
 * deleted at any time. Nothing is sent before she agrees.
 *
 * Coach: creates a room, sends the invite link, and reads the reports with a
 * key that only their browser holds (or a private dashboard link they can open
 * on another device).
 *
 * Separately, every visitor is asked once — and only if the owner has switched
 * it on — whether they want to help improve the app. Saying yes sends the same
 * progress, anonymously (no name), after each lesson. Saying no sends nothing,
 * and the question is not asked again.
 */
import { decodeTransfer, encodeTransfer } from "./backup";
import { loadProgress, type DutchSave } from "./progress";
import { randomId, ROOM_ID, type LearnerReport } from "./room";

const LINK_KEY = "dutch-coach-link-v1";
const ROOMS_KEY = "dutch-coach-rooms-v1";
const IMPROVE_KEY = "dutch-improve-v1";
const OWNER_KEY = "dutch-owner-key-v1";
/** Lessons finished within this window are sent together, not one by one. */
const AUTO_GAP_MS = 20_000;

export interface CoachLink {
  room: string;
  label: string;
  learner: string;
  token: string;
  name: string;
  auto: boolean;
  lastSent?: number;
  lastFailed?: boolean;
}

export interface CoachRoomKey {
  room: string;
  key: string;
  label: string;
  created: number;
}

export class SyncError extends Error {
  constructor(public kind: "offline" | "gone" | "denied" | "invalid" | "server") {
    super(kind);
  }
}

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: the feature simply stays off */
  }
}

async function call(path: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  let res: Response;
  try {
    res = await fetch(path, { ...init, cache: "no-store", headers: { "content-type": "application/json", ...(init.headers ?? {}) } });
  } catch {
    throw new SyncError("offline");
  }
  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    /* non-JSON: no API here (e.g. a plain static host) */
    throw new SyncError("offline");
  }
  if (res.ok) return body;
  if (res.status === 404) throw new SyncError("gone");
  if (res.status === 403) throw new SyncError("denied");
  if (res.status === 400 || res.status === 413) throw new SyncError("invalid");
  throw new SyncError("server");
}

export const validRoom = (room: string | null): room is string => !!room && ROOM_ID.test(room);

/* ---------------------------------------------------------------- learner */

export const loadLink = () => read<CoachLink>(LINK_KEY);
export const saveLink = (link: CoachLink | null) => write(LINK_KEY, link);

/** The coach's display name for an invite, or throws (`gone` if it is not valid). */
export async function roomInfo(room: string): Promise<{ label: string }> {
  const body = await call(`/api/rooms/${room}`);
  return { label: typeof body.label === "string" ? body.label : "" };
}

/** Accept an invite: create this browser's learner identity for the room. */
export function joinRoom(room: string, label: string, name: string): CoachLink {
  const link: CoachLink = { room, label, learner: randomId(16), token: randomId(32), name: name.trim().slice(0, 40), auto: true };
  saveLink(link);
  return link;
}

export async function sendNow(link: CoachLink, save: DutchSave = loadProgress()): Promise<CoachLink> {
  try {
    const code = await encodeTransfer(save);
    const body = await call(`/api/rooms/${link.room}/reports`, {
      method: "POST",
      body: JSON.stringify({ learner: link.learner, token: link.token, name: link.name, code }),
    });
    const next = { ...link, lastSent: typeof body.sentAt === "number" ? body.sentAt : Date.now(), lastFailed: false };
    saveLink(next);
    return next;
  } catch (e) {
    saveLink({ ...link, lastFailed: true });
    throw e;
  }
}

let pending: ReturnType<typeof setTimeout> | null = null;

let pendingImprove: ReturnType<typeof setTimeout> | null = null;

const gap = (lastSent?: number) => Math.min(AUTO_GAP_MS, lastSent ? Math.max(0, AUTO_GAP_MS - (Date.now() - lastSent)) : 0);

/** After a lesson: send to whoever she agreed to send to. Never throws. */
export function autoSend(): void {
  const link = loadLink();
  if (link?.auto) {
    if (pending) clearTimeout(pending);
    pending = setTimeout(() => {
      pending = null;
      const current = loadLink();
      if (current?.auto) sendNow(current).catch(() => undefined);
    }, gap(link.lastSent));
  }
  const help = loadImprove();
  if (help?.choice === "yes") {
    if (pendingImprove) clearTimeout(pendingImprove);
    pendingImprove = setTimeout(() => {
      pendingImprove = null;
      const current = loadImprove();
      if (current?.choice === "yes") sendImprove(current).catch(() => undefined);
    }, gap(help.lastSent));
  }
}

/** Stop sharing and delete her data on the coach's side. */
export async function leaveRoom(link: CoachLink): Promise<void> {
  try {
    await call(`/api/rooms/${link.room}/learners/${link.learner}`, { method: "DELETE", headers: { "x-learner-token": link.token } });
  } catch (e) {
    // A room the coach already closed has nothing left to delete.
    if (!(e instanceof SyncError && e.kind === "gone")) throw e;
  }
  saveLink(null);
}

/* ------------------------------------------------------------------ coach */

export const loadRooms = () => read<CoachRoomKey[]>(ROOMS_KEY) ?? [];
export const saveRooms = (rooms: CoachRoomKey[]) => write(ROOMS_KEY, rooms);

export async function createRoom(label: string): Promise<CoachRoomKey> {
  const body = await call("/api/rooms", { method: "POST", body: JSON.stringify({ label: label.trim().slice(0, 40) }) });
  const room: CoachRoomKey = { room: String(body.room), key: String(body.key), label: label.trim().slice(0, 40), created: Date.now() };
  saveRooms([...loadRooms(), room]);
  return room;
}

export interface LiveLearner extends Omit<LearnerReport, "code"> {
  save: DutchSave | null;
}

export async function fetchReports(room: CoachRoomKey): Promise<LiveLearner[]> {
  const body = await call(`/api/rooms/${room.room}/reports`, { headers: { authorization: `Bearer ${room.key}` } });
  const list = Array.isArray(body.learners) ? (body.learners as LearnerReport[]) : [];
  return Promise.all(
    list.map(async ({ code, ...rest }) => ({ ...rest, save: await decodeTransfer(code).catch(() => null) })),
  );
}

export async function removeLearner(room: CoachRoomKey, learner: string): Promise<void> {
  await call(`/api/rooms/${room.room}/learners/${learner}`, { method: "DELETE", headers: { authorization: `Bearer ${room.key}` } });
}

export async function closeRoom(room: CoachRoomKey): Promise<void> {
  try {
    await call(`/api/rooms/${room.room}`, { method: "DELETE", headers: { authorization: `Bearer ${room.key}` } });
  } catch (e) {
    if (!(e instanceof SyncError && e.kind === "gone")) throw e;
  }
  saveRooms(loadRooms().filter((r) => r.room !== room.room));
}

export const inviteLink = (room: string) => `${window.location.origin}/dutch?join=${room}`;
export const dashboardLink = (r: CoachRoomKey) => `${window.location.origin}/dutch/coach#room=${r.room}&key=${r.key}`;

/** A dashboard link opened on another device: remember the room, then hide the key from the address bar. */
export function adoptDashboardLink(): void {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const room = params.get("room");
  const key = params.get("key");
  if (!validRoom(room) || !key || !/^[a-z0-9]{16,64}$/.test(key)) return;
  if (!loadRooms().some((r) => r.room === room)) saveRooms([...loadRooms(), { room, key, label: "", created: Date.now() }]);
  window.history.replaceState(null, "", window.location.pathname);
}

/* ------------------------------------------------- help improve the app */

export interface ImproveChoice {
  choice: "yes" | "no";
  learner?: string;
  token?: string;
  lastSent?: number;
}

export const loadImprove = () => read<ImproveChoice>(IMPROVE_KEY);
const saveImprove = (c: ImproveChoice | null) => write(IMPROVE_KEY, c);

/** Whether the owner has switched the opt-in on. Unreachable counts as off. */
export async function improveEnabled(): Promise<boolean> {
  try {
    return (await call("/api/improve")).enabled === true;
  } catch {
    return false;
  }
}

async function sendImprove(c: ImproveChoice): Promise<void> {
  if (!c.learner || !c.token) return;
  const code = await encodeTransfer(loadProgress());
  const body = await call("/api/improve/reports", {
    method: "POST",
    body: JSON.stringify({ learner: c.learner, token: c.token, code }),
  });
  saveImprove({ ...c, lastSent: typeof body.sentAt === "number" ? body.sentAt : Date.now() });
}

/** Her answer to "help improve the app?". Yes sends right away; no sends nothing. */
export async function chooseImprove(yes: boolean): Promise<void> {
  if (!yes) {
    saveImprove({ choice: "no" });
    return;
  }
  const c: ImproveChoice = { choice: "yes", learner: randomId(16), token: randomId(32) };
  saveImprove(c);
  await sendImprove(c).catch(() => undefined); // the next lesson retries
}

/** Change of mind: stop, and delete what was already sent. */
export async function stopImprove(): Promise<void> {
  const c = loadImprove();
  if (c?.learner && c.token) {
    try {
      await call(`/api/improve/learners/${c.learner}`, { method: "DELETE", headers: { "x-learner-token": c.token } });
    } catch (e) {
      if (!(e instanceof SyncError && e.kind === "gone")) throw e;
    }
  }
  saveImprove({ choice: "no" });
}

/* ------------------------------------------------------- owner (you) */

export const loadOwnerKey = () => read<string>(OWNER_KEY);
export const saveOwnerKey = (key: string | null) => write(OWNER_KEY, key);
export const newOwnerKey = () => randomId(40);

export interface ImproveLearner {
  learner: string;
  firstSent: number;
  sentAt: number;
  sends: number;
}

export async function fetchImproveList(key: string): Promise<ImproveLearner[]> {
  const body = await call("/api/improve/reports", { headers: { authorization: `Bearer ${key}` } });
  return Array.isArray(body.learners) ? (body.learners as ImproveLearner[]) : [];
}

export async function fetchImproveReport(key: string, learner: string): Promise<DutchSave> {
  const body = await call(`/api/improve/learners/${learner}`, { headers: { authorization: `Bearer ${key}` } });
  return decodeTransfer(String(body.code ?? ""));
}

export async function removeImproveLearner(key: string, learner: string): Promise<void> {
  await call(`/api/improve/learners/${learner}`, { method: "DELETE", headers: { authorization: `Bearer ${key}` } });
}
