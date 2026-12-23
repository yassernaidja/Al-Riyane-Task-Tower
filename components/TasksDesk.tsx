"use client";

import { FormEvent, useEffect, useState } from "react";
import { useLang } from "./LangProvider";
import { useDesk } from "./useDesk";
import { deskNotes, deskTitle } from "@/lib/i18n";

export function TasksDesk() {
  const { lang, copy } = useLang();
  const { state, error, busy, refresh, send } = useDesk();
  const [title, setTitle] = useState<string>(copy.deskTask);
  const [notes, setNotes] = useState<string>("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const task = state?.tasks[0];
    if (!task || ready) return;
    setTitle(deskTitle(task.title, lang));
    setNotes(deskNotes(task.notes, lang));
    setReady(true);
  }, [state, ready, lang, copy.deskTask]);

  if (!state || !state.tasks[0]) {
    return (
      <div>
        <p className="muted">{error || copy.loadingTask}</p>
        {error ? <button className="btn btn-fill mt-4" onClick={() => refresh().catch(() => undefined)}>{copy.retry}</button> : null}
      </div>
    );
  }

  const task = state.tasks[0];

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await send(`/api/desk/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ title, notes, recurring: true }),
    }).catch(() => undefined);
  }

  return (
    <section className="desk-page">
      <p className="kicker">{copy.plan}</p>
      <h1 className="mt-2 text-5xl">{copy.task}</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">{copy.taskLead}</p>
      {error ? <p className="notice">{error}</p> : null}
      <form className="card mt-6 grid max-w-2xl gap-3 p-5" onSubmit={onSubmit}>
        <label><span className="label">{copy.title}</span><input className="field" value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
        <label><span className="label">{copy.notes}</span><input className="field" value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
        <div><button className="btn btn-fill" type="submit" disabled={Boolean(busy)}>{copy.saveTask}</button></div>
      </form>
    </section>
  );
}
