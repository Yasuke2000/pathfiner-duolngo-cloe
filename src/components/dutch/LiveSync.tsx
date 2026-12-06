"use client";

import { useCallback, useEffect, useState } from "react";
import { useUi } from "./settings";
import { IconCopy, IconRepeat, IconSend } from "./icons";
import {
  adoptDashboardLink,
  chooseImprove,
  closeRoom,
  fetchImproveList,
  fetchImproveReport,
  improveEnabled,
  loadImprove,
  loadOwnerKey,
  newOwnerKey,
  removeImproveLearner,
  saveOwnerKey,
  stopImprove,
  type ImproveLearner,
  createRoom,
  dashboardLink,
  fetchReports,
  inviteLink,
  joinRoom,
  leaveRoom,
  loadLink,
  loadRooms,
  removeLearner,
  roomInfo,
  saveLink,
  sendNow,
  SyncError,
  type CoachLink,
  type CoachRoomKey,
  type LiveLearner,
} from "@/dutch/coach-sync";
import type { DutchSave } from "@/dutch/progress";
import type { UiKey } from "@/dutch/ui";

/** "just now", "5 min ago", "3 h ago", "2 days ago". */
export function useAgo() {
  const { t } = useUi();
  return (ts: number, now = Date.now()) => {
    const min = Math.floor((now - ts) / 60_000);
    if (min < 1) return t("time.now");
    if (min < 60) return t("time.min", { n: min });
    const hours = Math.floor(min / 60);
    if (hours < 24) return t("time.hour", { n: hours });
    const days = Math.floor(hours / 24);
    return days === 1 ? t("coach.last.yesterday") : t("coach.last.days", { n: days });
  };
}

const errorKey = (e: unknown): UiKey => `sync.err.${e instanceof SyncError ? e.kind : "server"}` as UiKey;

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/* ============================================================ learner side */

/**
 * Shown when she opens an invite link. Nothing is sent until she presses
 * Connect, and the card says exactly what will be shared.
 */
export function JoinCard({ room, onDone }: { room: string; onDone: () => void }) {
  const { t } = useUi();
  const [state, setState] = useState<"checking" | "ask" | "gone" | "offline" | "busy" | "done">("checking");
  const [label, setLabel] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<UiKey | null>(null);

  useEffect(() => {
    let alive = true;
    roomInfo(room)
      .then((info) => {
        if (!alive) return;
        setLabel(info.label);
        setState("ask");
      })
      .catch((e) => alive && setState(e instanceof SyncError && e.kind === "gone" ? "gone" : "offline"));
    return () => {
      alive = false;
    };
  }, [room]);

  async function connect() {
    setState("busy");
    setError(null);
    const link = joinRoom(room, label, name);
    try {
      await sendNow(link);
      setState("done");
    } catch (e) {
      // She agreed; the connection stays and the next lesson retries.
      setError(errorKey(e));
      setState("done");
    }
  }

  const title = label ? t("join.title", { coach: label }) : t("join.title.anon");

  return (
    <section className="dk-panel wide dk-join" aria-live="polite">
      {state === "checking" && <p className="dk-muted">{t("join.checking")}</p>}
      {(state === "gone" || state === "offline") && (
        <>
          <p className="dk-msg err" role="alert">
            {t(state === "gone" ? "join.gone" : "join.offline")}
          </p>
          <button className="dk-btn sm" onClick={onDone}>
            {t("join.no")}
          </button>
        </>
      )}
      {(state === "ask" || state === "busy") && (
        <>
          <h2>{title}</h2>
          <p className="dk-panel-sub wide">{t("join.body")}</p>
          <p className="dk-join-what">{t("join.what")}</p>
          <label className="dk-join-name">
            <span>{t("join.name.label")}</span>
            <input
              type="text"
              value={name}
              maxLength={40}
              autoComplete="given-name"
              placeholder={t("join.name.placeholder")}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <div className="dk-backup-actions">
            <button className="dk-btn primary" onClick={connect} disabled={state === "busy"}>
              <IconSend size={16} /> {t("join.yes")}
            </button>
            <button className="dk-btn" onClick={onDone} disabled={state === "busy"}>
              {t("join.no")}
            </button>
          </div>
        </>
      )}
      {state === "done" && (
        <>
          <p className={`dk-msg ${error ? "err" : "ok"}`} role="status">
            {error ? t(error) : label ? t("join.done", { coach: label }) : t("join.done.anon")}
          </p>
          <button className="dk-btn sm" onClick={onDone}>
            OK
          </button>
        </>
      )}
    </section>
  );
}

/** Progress tab: the live connection, if she has one. Returns null otherwise. */
export function LearnerLivePanel({ onLeft }: { onLeft: () => void }) {
  const { t } = useUi();
  const ago = useAgo();
  const [link, setLink] = useState<CoachLink | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => setLink(loadLink()), []);
  if (!link) return null;

  async function send() {
    if (!link) return;
    setBusy(true);
    try {
      setLink(await sendNow(link));
      setMessage({ kind: "ok", text: t("live.sent") });
    } catch (e) {
      setLink(loadLink());
      setMessage({ kind: "err", text: t(errorKey(e)) });
    }
    setBusy(false);
  }

  function toggleAuto(auto: boolean) {
    if (!link) return;
    const next = { ...link, auto };
    saveLink(next);
    setLink(next);
  }

  async function stop() {
    if (!link || !confirm(t("live.stop.confirm"))) return;
    setBusy(true);
    try {
      await leaveRoom(link);
      setLink(null);
      onLeft();
    } catch (e) {
      setMessage({ kind: "err", text: t(errorKey(e)) });
    }
    setBusy(false);
  }

  return (
    <div className="dk-live">
      <h2>{link.label ? t("live.title", { coach: link.label }) : t("live.title.anon")}</h2>
      <p className="dk-panel-sub wide">{t("live.sub")}</p>
      <p className="dk-live-status">
        <span className={`dk-live-dot ${link.lastFailed ? "bad" : link.lastSent ? "ok" : ""}`} aria-hidden />
        {link.lastSent ? t("live.last", { when: ago(link.lastSent) }) : t("live.never")}
      </p>
      {link.lastFailed && <p className="dk-muted">{t("live.failed")}</p>}
      <div className="dk-backup-actions">
        <button className="dk-btn primary" onClick={send} disabled={busy}>
          <IconSend size={16} /> {t("live.send")}
        </button>
      </div>
      <label className="dk-live-auto">
        <input type="checkbox" checked={link.auto} onChange={(e) => toggleAuto(e.target.checked)} />
        <span>{t("live.auto")}</span>
      </label>
      {message && (
        <p className={`dk-msg ${message.kind}`} role="status">
          {message.text}
        </p>
      )}
      <button className="dk-link danger dk-live-stop" onClick={stop} disabled={busy}>
        {t("live.stop")}
      </button>
    </div>
  );
}

/* ============================================================== coach side */

const REFRESH_MS = 20_000;

export function CoachLivePanel({ onOpen }: { onOpen: (room: CoachRoomKey, learner: LiveLearner) => void }) {
  const { t } = useUi();
  const [rooms, setRooms] = useState<CoachRoomKey[]>([]);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<UiKey | null>(null);

  useEffect(() => {
    // A private dashboard link opened on this device adds its room first.
    adoptDashboardLink();
    setRooms(loadRooms());
  }, []);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      await createRoom(label);
      setRooms(loadRooms());
    } catch (e) {
      setError(e instanceof SyncError && e.kind === "offline" ? "coachlive.offline" : errorKey(e));
    }
    setBusy(false);
  }

  return (
    <section className="dk-panel dk-coach-live">
      <h2>{t("coachlive.title")}</h2>
      {rooms.length === 0 ? (
        <>
          <p className="dk-panel-sub wide">{t("coachlive.lead")}</p>
          <label className="dk-join-name">
            <span>{t("coachlive.label")}</span>
            <input
              type="text"
              value={label}
              maxLength={40}
              placeholder={t("coachlive.label.placeholder")}
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>
          <div className="dk-backup-actions">
            <button className="dk-btn primary" onClick={create} disabled={busy}>
              {t("coachlive.create")}
            </button>
          </div>
          {error && (
            <p className="dk-msg err" role="alert">
              {t(error)}
            </p>
          )}
        </>
      ) : (
        rooms.map((r) => <RoomView key={r.room} room={r} onOpen={onOpen} onClosed={() => setRooms(loadRooms())} />)
      )}
    </section>
  );
}

function RoomView({ room, onOpen, onClosed }: { room: CoachRoomKey; onOpen: (room: CoachRoomKey, l: LiveLearner) => void; onClosed: () => void }) {
  const { t } = useUi();
  const ago = useAgo();
  const [learners, setLearners] = useState<LiveLearner[] | null>(null);
  const [updated, setUpdated] = useState<number | null>(null);
  const [error, setError] = useState<UiKey | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLearners(await fetchReports(room));
      setUpdated(Date.now());
      setError(null);
    } catch (e) {
      setError(
        e instanceof SyncError && e.kind === "offline"
          ? "coachlive.offline"
          : e instanceof SyncError && (e.kind === "denied" || e.kind === "gone")
            ? "coachlive.denied"
            : errorKey(e),
      );
    }
  }, [room]);

  useEffect(() => {
    refresh();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [refresh]);

  async function copyText(what: string, text: string) {
    if (await copy(text)) {
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    }
  }

  async function remove(l: LiveLearner) {
    if (!confirm(t("coachlive.remove.confirm"))) return;
    try {
      await removeLearner(room, l.learner);
      refresh();
    } catch (e) {
      setError(errorKey(e));
    }
  }

  async function close() {
    if (!confirm(t("coachlive.close.confirm"))) return;
    try {
      await closeRoom(room);
      onClosed();
    } catch (e) {
      setError(errorKey(e));
    }
  }

  const invite = inviteLink(room.room);

  return (
    <div className="dk-room">
      <p className="dk-room-label">{t("coachlive.invite")}</p>
      <div className="dk-room-link">
        <input readOnly value={invite} aria-label={t("coachlive.invite")} onFocus={(e) => e.currentTarget.select()} />
        <button className="dk-btn sm" onClick={() => copyText("invite", invite)}>
          <IconCopy size={15} /> {copied === "invite" ? t("coachlive.copied") : t("coachlive.copy")}
        </button>
      </div>

      <div className="dk-room-head">
        <span className="dk-muted">{updated ? t("coachlive.updated", { time: ago(updated) }) : ""}</span>
        <button className="dk-btn sm" onClick={refresh}>
          <IconRepeat size={15} /> {t("coachlive.refresh")}
        </button>
      </div>

      {error && (
        <p className="dk-msg err" role="alert">
          {t(error)}
        </p>
      )}

      {learners && learners.length === 0 && <p className="dk-muted">{t("coachlive.waiting")}</p>}
      {learners && learners.length > 0 && (
        <ul className="dk-learners">
          {learners.map((l) => (
            <li key={l.learner}>
              <span className="dk-live-dot ok" aria-hidden />
              <span className="name">{l.name || t("coachlive.unnamed")}</span>
              <span className="meta">
                {ago(l.sentAt)} · {l.sends === 1 ? t("coachlive.sends.one") : t("coachlive.sends", { n: l.sends })}
              </span>
              <span className="acts">
                <button className="dk-btn primary sm" onClick={() => l.save && onOpen(room, l)} disabled={!l.save}>
                  {t("coachlive.open")}
                </button>
                <button className="dk-link danger" onClick={() => remove(l)}>
                  {t("coachlive.remove")}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="dk-room-foot">
        <div>
          <button className="dk-link" onClick={() => copyText("device", dashboardLink(room))}>
            {copied === "device" ? t("coachlive.copied") : t("coachlive.device")}
          </button>
          <span className="dk-muted">{t("coachlive.device.help")}</span>
        </div>
        <button className="dk-link danger" onClick={close}>
          {t("coachlive.close")}
        </button>
      </div>
    </div>
  );
}

/* ================================================ help improve the app */

/**
 * The first-visit question. Both answers are one tap and equally visible; the
 * details are one more tap away. Nothing is sent unless she says yes.
 */
export function ImproveCard({ onDone }: { onDone: () => void }) {
  const { t } = useUi();
  const [state, setState] = useState<"ask" | "busy" | "thanks">("ask");

  async function answer(yes: boolean) {
    setState("busy");
    await chooseImprove(yes);
    if (yes) setState("thanks");
    else onDone();
  }

  return (
    <section className="dk-panel wide dk-join dk-improve" aria-labelledby="dk-improve-title">
      {state === "thanks" ? (
        <>
          <p className="dk-msg ok" role="status">
            {t("improve.thanks")}
          </p>
          <button className="dk-btn sm" onClick={onDone}>
            OK
          </button>
        </>
      ) : (
        <>
          <h2 id="dk-improve-title">{t("improve.title")}</h2>
          <p className="dk-panel-sub wide">{t("improve.body")}</p>
          <p className="dk-join-what">{t("improve.promise")}</p>
          <details className="dk-improve-more">
            <summary>{t("improve.more")}</summary>
            <p>{t("improve.details")}</p>
          </details>
          <div className="dk-backup-actions dk-improve-acts">
            <button className="dk-btn" onClick={() => answer(true)} disabled={state === "busy"}>
              {t("improve.yes")}
            </button>
            <button className="dk-btn" onClick={() => answer(false)} disabled={state === "busy"}>
              {t("improve.no")}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

/** Progress tab: the same choice as a switch. Hidden when the owner hasn't switched it on. */
export function ImproveToggle() {
  const { t } = useUi();
  const [enabled, setEnabled] = useState(false);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setOn(loadImprove()?.choice === "yes");
    let alive = true;
    improveEnabled().then((v) => alive && setEnabled(v));
    return () => {
      alive = false;
    };
  }, []);

  if (!enabled) return null;

  async function change(next: boolean) {
    setMessage(null);
    if (next) {
      setBusy(true);
      await chooseImprove(true);
      setOn(true);
      setBusy(false);
      return;
    }
    if (!confirm(t("improve.stop.confirm"))) return;
    setBusy(true);
    try {
      await stopImprove();
      setOn(false);
      setMessage({ kind: "ok", text: t("improve.stopped") });
    } catch (e) {
      setMessage({ kind: "err", text: t(errorKey(e)) });
    }
    setBusy(false);
  }

  return (
    <div className="dk-improve-toggle">
      <label className="dk-live-auto">
        <input type="checkbox" checked={on} disabled={busy} onChange={(e) => change(e.target.checked)} />
        <span>{t("improve.toggle")}</span>
      </label>
      <p className="dk-muted">{t("improve.toggle.sub")}</p>
      {message && (
        <p className={`dk-msg ${message.kind}`} role="status">
          {message.text}
        </p>
      )}
    </div>
  );
}

/** Coach view: the owner's anonymous opt-in data, and the one-time key setup. */
export function OwnerPanel({ onOpen }: { onOpen: (learner: ImproveLearner, save: DutchSave) => void }) {
  const { t } = useUi();
  const ago = useAgo();
  const [key, setKey] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false);
  const [paste, setPaste] = useState("");
  const [learners, setLearners] = useState<ImproveLearner[] | null>(null);
  const [error, setError] = useState<UiKey | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => setKey(loadOwnerKey()), []);

  const refresh = useCallback(async () => {
    if (!key) return;
    try {
      setLearners(await fetchImproveList(key));
      setError(null);
    } catch (e) {
      setLearners(null);
      setError(
        e instanceof SyncError && e.kind === "gone"
          ? "owner.disabled"
          : e instanceof SyncError && e.kind === "denied"
            ? "owner.denied"
            : e instanceof SyncError && e.kind === "offline"
              ? "coachlive.offline"
              : errorKey(e),
      );
    }
  }, [key]);

  useEffect(() => {
    refresh();
    const id = setInterval(() => document.visibilityState === "visible" && refresh(), REFRESH_MS);
    return () => clearInterval(id);
  }, [refresh]);

  function adoptKey(k: string) {
    saveOwnerKey(k);
    setKey(k);
  }

  async function open(l: ImproveLearner) {
    if (!key) return;
    try {
      onOpen(l, await fetchImproveReport(key, l.learner));
    } catch (e) {
      setError(errorKey(e));
    }
  }

  async function remove(l: ImproveLearner) {
    if (!key || !confirm(t("coachlive.remove.confirm"))) return;
    try {
      await removeImproveLearner(key, l.learner);
      refresh();
    } catch (e) {
      setError(errorKey(e));
    }
  }

  return (
    <section className="dk-panel dk-coach-live">
      <h2>{t("owner.title")}</h2>
      {!key ? (
        <>
          <p className="dk-panel-sub wide">{t("owner.lead")}</p>
          <div className="dk-backup-actions">
            <button
              className="dk-btn primary"
              onClick={() => {
                adoptKey(newOwnerKey());
                setFresh(true);
              }}
            >
              {t("owner.gen")}
            </button>
          </div>
          <div className="dk-room-link dk-owner-paste">
            <input
              type="password"
              value={paste}
              autoComplete="off"
              aria-label={t("owner.have")}
              placeholder={t("owner.have")}
              onChange={(e) => setPaste(e.target.value)}
            />
            <button className="dk-btn sm" disabled={paste.trim().length < 16} onClick={() => adoptKey(paste.trim())}>
              {t("owner.use")}
            </button>
          </div>
        </>
      ) : (
        <>
          {(fresh || error === "owner.disabled") && (
            <div className="dk-owner-setup">
              <p>{t("owner.step1")}</p>
              <div className="dk-room-link">
                <input readOnly value={key} aria-label="OWNER_KEY" onFocus={(e) => e.currentTarget.select()} />
                <button
                  className="dk-btn sm"
                  onClick={async () => {
                    if (await copy(key)) {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }
                  }}
                >
                  <IconCopy size={15} /> {copied ? t("coachlive.copied") : t("owner.copy")}
                </button>
              </div>
              <p>{t("owner.step2")}</p>
              <p>{t("owner.step3")}</p>
            </div>
          )}

          <div className="dk-room-head">
            <span className="dk-muted">
              {learners === null
                ? ""
                : learners.length === 0
                  ? t("owner.none")
                  : learners.length === 1
                    ? t("owner.count.one")
                    : t("owner.count", { n: learners.length })}
            </span>
            <button className="dk-btn sm" onClick={refresh}>
              <IconRepeat size={15} /> {t("coachlive.refresh")}
            </button>
          </div>

          {error && (
            <p className="dk-msg err" role="alert">
              {t(error)}
            </p>
          )}

          {learners && learners.length > 0 && (
            <ul className="dk-learners">
              {learners.map((l) => (
                <li key={l.learner}>
                  <span className="dk-live-dot ok" aria-hidden />
                  <span className="name">{t("owner.anon", { id: l.learner.slice(0, 4) })}</span>
                  <span className="meta">
                    {ago(l.sentAt)} · {l.sends === 1 ? t("coachlive.sends.one") : t("coachlive.sends", { n: l.sends })}
                  </span>
                  <span className="acts">
                    <button className="dk-btn primary sm" onClick={() => open(l)}>
                      {t("coachlive.open")}
                    </button>
                    <button className="dk-link danger" onClick={() => remove(l)}>
                      {t("coachlive.remove")}
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="dk-room-foot">
            <span />
            <button
              className="dk-link danger"
              onClick={() => {
                saveOwnerKey(null);
                setKey(null);
                setLearners(null);
                setError(null);
                setFresh(false);
              }}
            >
              {t("owner.forget")}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
