import { describe, expect, it } from "vitest";
import { canonicalTransfer, decodeTransfer, encodeTransfer } from "./backup";
import { emptySave, type DutchSave } from "./progress";
import { handleRoom, randomId, ROOM_LIMITS, sha256Hex, type RoomOp, type RoomStore } from "./room";

function memoryStore(): RoomStore & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>();
  return {
    data,
    async get<T>(k: string) {
      return data.get(k) as T | undefined;
    },
    async put(k: string, v: unknown) {
      data.set(k, structuredClone(v));
    },
    async delete(k: string) {
      return data.delete(k);
    },
    async list<T>({ prefix }: { prefix: string }) {
      return new Map([...data].filter(([k]) => k.startsWith(prefix))) as Map<string, T>;
    },
    async deleteAll() {
      data.clear();
    },
  };
}

const KEY = "coachkey1234567890abcdef";
const TOKEN = "learnertoken1234567890";
const save = (xp: number): DutchSave => ({ ...emptySave(), xp, terms: { "les:hallo": { box: 2, due: 1, seen: 3, correct: 2 } } });

async function setup() {
  const store = memoryStore();
  let now = 1_000_000;
  const run = (op: RoomOp) => handleRoom(op, store, now, canonicalTransfer);
  const tick = (ms: number) => (now += ms);
  expect((await run({ op: "init", keyHash: await sha256Hex(KEY), label: "Coach" })).status).toBe(201);
  return { store, run, tick };
}

describe("live coaching room", () => {
  it("lets a learner send and the coach read it back", async () => {
    const { run } = await setup();
    const code = await encodeTransfer(save(42));
    const sent = await run({ op: "report", learner: "learner01", token: TOKEN, name: "Sam", code });
    expect(sent.status).toBe(200);

    const list = await run({ op: "list", key: KEY });
    expect(list.status).toBe(200);
    const learners = list.body.learners as { name: string; code: string; sends: number }[];
    expect(learners).toHaveLength(1);
    expect(learners[0].name).toBe("Sam");
    expect(learners[0].sends).toBe(1);
    expect((await decodeTransfer(learners[0].code)).xp).toBe(42);
  });

  it("never shows reports without the coach key", async () => {
    const { run } = await setup();
    expect((await run({ op: "list", key: "wrongkey1234567890abcd" })).status).toBe(403);
    expect((await run({ op: "info" })).body).toEqual({ label: "Coach" });
  });

  it("does not let someone else overwrite or delete a learner", async () => {
    const { run, tick } = await setup();
    const code = await encodeTransfer(save(1));
    await run({ op: "report", learner: "learner01", token: TOKEN, name: "Sam", code });
    tick(10_000);
    const hijack = await run({ op: "report", learner: "learner01", token: "someoneelse1234567890", name: "X", code });
    expect(hijack.status).toBe(403);
    expect((await run({ op: "forget", learner: "learner01", token: "someoneelse1234567890" })).status).toBe(403);
  });

  it("lets the learner delete her own data, and the coach too", async () => {
    const { run, store } = await setup();
    const code = await encodeTransfer(save(1));
    await run({ op: "report", learner: "learner01", token: TOKEN, name: "", code });
    await run({ op: "report", learner: "learner02", token: TOKEN, name: "", code });
    expect((await run({ op: "forget", learner: "learner01", token: TOKEN })).status).toBe(200);
    expect((await run({ op: "forget", learner: "learner02", key: KEY })).status).toBe(200);
    expect([...store.data.keys()]).toEqual(["meta"]);
  });

  it("rejects anything that is not a progress code", async () => {
    const { run } = await setup();
    const res = await run({ op: "report", learner: "learner01", token: TOKEN, name: "", code: "CK1.notgzip" });
    expect(res.status).toBe(400);
    expect((await run({ op: "report", learner: "learner01", token: TOKEN, name: "", code: "x".repeat(ROOM_LIMITS.codeChars + 1) })).status).toBe(413);
  });

  it("refuses a code that inflates far beyond any real save", async () => {
    const bomb = new Uint8Array(20_000_000); // 20 MB of zeros gzips to ~20 KB
    const gz = new Uint8Array(await new Response(new Blob([bomb]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
    let bin = "";
    for (const b of gz) bin += String.fromCharCode(b);
    const code = "CK1." + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    await expect(canonicalTransfer(code)).rejects.toThrow();
  });

  it("counts sends, ignores double-taps, and stops at the learner cap", async () => {
    const { run, tick } = await setup();
    const code = await encodeTransfer(save(1));
    await run({ op: "report", learner: "learner01", token: TOKEN, name: "", code });
    const doubleTap = await run({ op: "report", learner: "learner01", token: TOKEN, name: "", code });
    expect(doubleTap.body.skipped).toBe(true);
    tick(ROOM_LIMITS.minIntervalMs);
    await run({ op: "report", learner: "learner01", token: TOKEN, name: "", code });
    const list = await run({ op: "list", key: KEY });
    expect((list.body.learners as { sends: number }[])[0].sends).toBe(2);

    for (let i = 2; i <= ROOM_LIMITS.learners; i++) {
      await run({ op: "report", learner: `learner${String(i).padStart(2, "0")}`, token: TOKEN, name: "", code });
    }
    expect((await run({ op: "report", learner: "learnerxx", token: TOKEN, name: "", code })).body.error).toBe("room-full");
  });

  it("closing a room removes everything", async () => {
    const { run, store } = await setup();
    await run({ op: "report", learner: "learner01", token: TOKEN, name: "", code: await encodeTransfer(save(1)) });
    expect((await run({ op: "close", key: KEY })).status).toBe(200);
    expect(store.data.size).toBe(0);
    expect((await run({ op: "info" })).status).toBe(404);
  });

  it("makes unambiguous random ids", () => {
    const id = randomId(12);
    expect(id).toMatch(/^[a-z2-9]{12}$/);
    expect(id).not.toMatch(/[01ilo]/);
  });
});

describe("the app-wide opt-in room", () => {
  it("is created from the server's owner key and follows a new key", async () => {
    const store = memoryStore();
    const run = (op: RoomOp) => handleRoom(op, store, 1, canonicalTransfer, { maxLearners: 5000 });
    expect((await run({ op: "report", learner: "learner01", token: TOKEN, name: "", code: await encodeTransfer(save(1)) })).status).toBe(404);

    expect((await run({ op: "ensure", keyHash: await sha256Hex("OwnerKey_1234567890") })).status).toBe(200);
    await run({ op: "report", learner: "learner01", token: TOKEN, name: "", code: await encodeTransfer(save(5)) });
    expect((await run({ op: "list", key: "OwnerKey_1234567890" })).status).toBe(200);

    // The owner changes the key: the old one stops working, the data stays.
    await run({ op: "ensure", keyHash: await sha256Hex("NewOwnerKey_0987654321") });
    expect((await run({ op: "list", key: "OwnerKey_1234567890" })).status).toBe(403);
    const list = await run({ op: "list", key: "NewOwnerKey_0987654321", codes: false });
    const learners = list.body.learners as { learner: string; code: string }[];
    expect(learners).toHaveLength(1);
    expect(learners[0].code).toBe("");

    const one = await run({ op: "get", key: "NewOwnerKey_0987654321", learner: "learner01" });
    expect((await decodeTransfer(one.body.code as string)).xp).toBe(5);
    expect((await run({ op: "get", key: "wrongkeywrongkey1234", learner: "learner01" })).status).toBe(403);
  });

  it("holds more learners than a coach's room", async () => {
    const store = memoryStore();
    const run = (op: RoomOp) => handleRoom(op, store, 1, canonicalTransfer, { maxLearners: 5000 });
    await run({ op: "ensure", keyHash: await sha256Hex(KEY) });
    const code = await encodeTransfer(save(1));
    for (let i = 0; i <= ROOM_LIMITS.learners; i++) {
      const res = await run({ op: "report", learner: `learner${String(i).padStart(3, "0")}`, token: TOKEN, name: "", code });
      expect(res.status).toBe(200);
    }
  });
});
