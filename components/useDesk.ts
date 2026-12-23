"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "./LangProvider";
import { translateMessage } from "@/lib/i18n";
import type { DeskState } from "@/lib/types";

async function fetchJson(url: string, init?: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { ...init, cache: "no-store", credentials: "same-origin", signal: controller.signal });
    const text = await response.text();
    if (!response.ok) throw new Error("Could not load the tower");
    try {
      return JSON.parse(text) as DeskState;
    } catch {
      throw new Error("The tower sent an incomplete reply. Try again.");
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The tower took too long to answer. Try again.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function readDesk() {
  return fetchJson("/api/desk/state");
}

export function useDesk() {
  const { lang, copy } = useLang();
  const [state, setState] = useState<DeskState | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const busyRef = useRef("");

  const refresh = useCallback(async () => {
    const next = await readDesk();
    setState(next);
    setError("");
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          await refresh();
          return;
        } catch (err) {
          if (cancelled) return;
          if (attempt === 4) setError(translateMessage(err instanceof Error ? err.message : copy.loadFailed, lang));
          else await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }
    })();
    const timer = setInterval(() => {
      if (busyRef.current) return;
      refresh().catch(() => undefined);
    }, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [refresh, copy.loadFailed, lang]);

  const send = useCallback(async (url: string, init?: RequestInit) => {
    busyRef.current = url;
    setBusy(url);
    setError("");
    try {
      const next = await fetchJson(url, {
        ...init,
        headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
      });
      setState(next);
      return next;
    } catch (err) {
      const message = err instanceof Error ? err.message : copy.saveFailed;
      setError(translateMessage(message === copy.loadFailed || message === "Could not load the tower" ? copy.saveFailed : message, lang));
      throw err;
    } finally {
      busyRef.current = "";
      setBusy("");
    }
  }, [copy.loadFailed, copy.saveFailed, lang]);

  return { state, error, busy, refresh, send };
}
