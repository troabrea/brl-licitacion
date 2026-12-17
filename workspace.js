import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { migrateV1, seed } from "./engine";
import {
  assignRowKeys,
  equal,
  mergeExpediente,
  validateExpediente,
} from "./expediente-data";

const storageKey = "baroli-tender-0006-v2";

function loadLocal() {
  try {
    const current = JSON.parse(localStorage.getItem(storageKey));
    if (validateExpediente(current)) return current;
    const previous = JSON.parse(localStorage.getItem("baroli-tender-0006-v1"));
    if (validateExpediente(previous)) return migrateV1(previous);
  } catch {
    // The standalone HTML can still be used when browser storage is unavailable.
  }
  return seed();
}

export async function expedienteRequest(body) {
  const response = await fetch("/api/expediente", {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    ...(body && {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  if (response.status !== 409 && !response.ok)
    throw new Error(response.status === 401 ? "auth" : "server");
  return { snapshot: await response.json(), conflict: response.status === 409 };
}

export function useExpediente(initial) {
  const [state, publish] = useState(() => ({
    base: initial,
    draft: initial ? initial.data : loadLocal(),
    saving: false,
    error: false,
    conflict: null,
    replace: false,
  }));
  const current = useRef(state);
  const shared = Boolean(initial);
  const pending = shared && state.draft !== state.base.data;

  function update(changes) {
    current.current = { ...current.current, ...changes };
    publish(current.current);
  }

  function set(next) {
    update({
      draft: typeof next === "function" ? next(current.current.draft) : next,
    });
  }

  function restore(next) {
    if (!shared) return set(next);
    update({
      draft: assignRowKeys(next, () => crypto.randomUUID()),
      replace: true,
      conflict: null,
    });
  }

  async function sync() {
    const { base, draft, saving, conflict } = current.current;
    if (!base || saving || conflict) return;
    const writing = draft !== base.data;
    update({ saving: true });
    try {
      const response = await expedienteRequest(
        writing ? { revision: base.revision, data: draft } : undefined,
      );
      const remote = response.snapshot;
      const live = current.current;
      if (writing && !response.conflict) {
        const latest = live.draft === draft;
        update({
          base: remote,
          draft: latest ? remote.data : live.draft,
          replace: !latest && live.replace,
          error: false,
        });
      } else if (remote.revision !== base.revision) {
        const merged = mergeExpediente(base.data, live.draft, remote.data);
        if (live.replace || merged.conflicts.length) {
          update({
            conflict: { remote },
            error: false,
          });
        } else {
          update({
            base: remote,
            draft: equal(merged.data, remote.data) ? remote.data : merged.data,
            error: false,
          });
        }
      } else {
        update({ error: false });
      }
    } catch (error) {
      update({ error: error.message === "auth" ? "auth" : "connection" });
    } finally {
      update({ saving: false });
    }
  }

  function resolve(preferLocal) {
    const { base, draft, conflict, replace } = current.current;
    const remote = conflict.remote;
    const merged = replace
      ? preferLocal
        ? draft
        : remote.data
      : mergeExpediente(base.data, draft, remote.data, preferLocal).data;
    update({
      base: remote,
      draft: equal(merged, remote.data) ? remote.data : merged,
      conflict: null,
      replace: replace && preferLocal,
    });
  }

  useLayoutEffect(() => {
    if (shared) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state.draft));
      if (current.current.error) update({ error: false });
    } catch {
      if (!current.current.error) update({ error: "local" });
    }
  }, [state.draft, shared]);

  useEffect(() => {
    if (!pending || state.saving || state.error || state.conflict) return;
    const timer = setTimeout(sync, 500);
    return () => clearTimeout(timer);
  }, [pending, state.draft, state.saving, state.error, state.conflict]);

  useEffect(() => {
    if (!shared) return;
    const timer = setInterval(sync, 5000);
    const onFocus = () => sync();
    const onUnload = (event) => {
      const { base, draft } = current.current;
      if (draft === base.data) return;
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [shared]);

  const conflicts =
    state.conflict && !state.replace
      ? mergeExpediente(
          state.base.data,
          state.draft,
          state.conflict.remote.data,
        ).conflicts
      : [];
  return { ...state, shared, pending, conflicts, set, restore, sync, resolve };
}
