"use client";

import { useLang } from "./LangProvider";
import { useDesk } from "./useDesk";

export function ConnectDesk() {
  const { copy } = useLang();
  const { state, error, refresh } = useDesk();
  if (!state) {
    return (
      <div>
        <p className="muted">{error || copy.loadingApi}</p>
        {error ? <button className="btn btn-fill mt-4" onClick={() => refresh().catch(() => undefined)}>{copy.retry}</button> : null}
      </div>
    );
  }
  const base = state.lanUrls[0] || (typeof window !== "undefined" ? window.location.origin : "");
  const rows = [
    ["GET", "/api/v1/health", copy.apiHealth],
    ["GET", "/api/v1/tower", copy.apiTower],
    ["GET", "/api/v1/tasks", copy.apiTasks],
    ["POST", "/api/v1/day/start", copy.apiStart],
    ["POST", "/api/v1/task/press", copy.apiPress],
    ["PATCH", "/api/v1/tasks/:id", copy.apiPatch],
  ] as const;
  return (
    <section className="desk-page">
      <p className="kicker">{copy.systems}</p>
      <h1 className="mt-2 text-5xl">{copy.api}</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">{copy.apiLead}</p>
      <div className="card mt-6 p-5">
        <p className="label">{copy.token}</p>
        <p className="mono break-all">{state.settings.token}</p>
      </div>
      <div className="mt-4 grid gap-3">
        {rows.map(([method, path, note]) => (
          <article key={path} className="card p-5">
            <p className="mono text-sm text-purple">{method} {base}{path}</p>
            <p className="mt-2 text-sm text-muted">{note}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
