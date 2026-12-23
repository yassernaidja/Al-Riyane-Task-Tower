"use client";

import { LightTube } from "./LightTube";
import { useLang } from "./LangProvider";
import type { DeskState, TaskStatus } from "@/lib/types";

export function TowerPreview({ state }: { state: DeskState }) {
  const { copy } = useLang();
  const labels: Record<TaskStatus, string> = { todo: copy.notDone, progress: copy.inProgress, done: copy.done };
  const task = state.tasks[0];
  const running = state.day.started && !state.day.closed && task;
  const lights = state.mode === "lights";
  return (
    <div className="card p-5">
      <p className="kicker">16 {copy.cells}</p>
      <h2 className="mt-2 text-3xl">{lights ? copy.modeLights : running ? labels[task.status] : copy.waiting}</h2>
      <p className="mt-2 text-sm text-muted">{state.today} · GPIO{state.settings.ledPin}</p>
      {lights ? (
        <div className="mt-4 grid place-items-center rounded-[1.2rem] bg-lavender p-4">
          <LightTube settings={state.settings} />
        </div>
      ) : (
        <div className="tower mt-4 rounded-[1.2rem] bg-lavender">
          {state.leds.map((color, index) => (
            <span
              key={index}
              className={`tower-led ${color === "000000" ? "off" : ""}`}
              title={`${copy.cell} ${index + 1}`}
              style={{ background: `#${color}`, color: `#${color}` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
