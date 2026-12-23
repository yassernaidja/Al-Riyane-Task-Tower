"use client";

import { LightTube } from "./LightTube";
import { ModeSwitch } from "./ModeSwitch";
import { TowerPreview } from "./TowerPreview";
import { useLang } from "./LangProvider";
import { useDesk } from "./useDesk";
import { deskNotes, deskTitle } from "@/lib/i18n";
import type { TaskStatus } from "@/lib/types";

const pills: Record<TaskStatus, string> = { todo: "pill-bad", progress: "pill-wait", done: "pill-good" };

export function TodayDesk() {
  const { lang, copy } = useLang();
  const { state, error, busy, refresh, send } = useDesk();
  const labels: Record<TaskStatus, string> = { todo: copy.notDone, progress: copy.inProgress, done: copy.done };
  const actions: Record<TaskStatus, string> = {
    todo: copy.runCells,
    progress: copy.markDone,
    done: copy.reset,
  };
  if (!state) {
    return (
      <div>
        <p className="muted">{error || copy.loadingTower}</p>
        {error ? <button className="btn btn-fill mt-4" onClick={() => refresh().catch(() => undefined)}>{copy.retry}</button> : null}
      </div>
    );
  }
  const task = state.tasks[0];
  const waiting = !state.day.started || state.day.closed || !task;
  const status: TaskStatus = waiting ? "todo" : task.status;
  const online = state.device.lastSeen && Date.now() - new Date(state.device.lastSeen).getTime() < 8000;

  return (
    <section className="desk-page">
      <p className="kicker">{copy.brand}</p>
      <h1 className="mt-2 text-5xl">{copy.today}</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">{copy.todayLead}</p>
      {error ? <p className="notice">{error}</p> : null}
      <div className="mt-5">
        <ModeSwitch
          mode={state.mode}
          busy={Boolean(busy)}
          onChange={(mode) => send("/api/desk/mode", { method: "PATCH", body: JSON.stringify({ mode }) }).catch(() => undefined)}
        />
      </div>
      {state.mode === "lights" ? (
        <div className="mt-6 grid items-start gap-4 lg:grid-cols-[8rem_minmax(0,1fr)]">
          <div className="card grid place-items-center p-5">
            <LightTube settings={state.settings} />
          </div>
          <div className="card p-5">
            <p className="text-sm text-muted">{copy.lights}</p>
            <h2 className="mt-2 text-4xl">{copy.modeLights}</h2>
            <p className="mt-2 text-sm text-muted">{copy.lightsHint}</p>
            <a className="btn btn-fill mt-6" href="/lights">{copy.openLights}</a>
          </div>
        </div>
      ) : (
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="card p-5">
          <p className="text-sm text-muted">{copy.deskButton} · GPIO{state.settings.buttonPin}</p>
          <h2 className="mt-2 text-4xl">{deskTitle(task?.title || copy.deskTask, lang)}</h2>
          {task?.notes ? <p className="mt-2 text-sm text-muted">{deskNotes(task.notes, lang)}</p> : null}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className={`pill ${waiting ? "" : pills[status]}`}>{waiting ? copy.waiting : labels[status]}</span>
            <span className="text-sm text-muted">{state.settings.ledCount} {copy.cells} · {online ? copy.towerLive : copy.towerIdle}</span>
          </div>
          <button
            className="btn btn-fill run-button mt-6"
            disabled={Boolean(busy) || !task}
            onClick={() => send("/api/desk/task/press", { method: "POST" }).catch(() => undefined)}
          >
            {busy ? copy.saving : actions[status]}
          </button>
        </div>
        <TowerPreview state={state} />
      </div>
      )}
    </section>
  );
}
