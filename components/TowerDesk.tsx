"use client";

import { TowerPreview } from "./TowerPreview";
import { useLang } from "./LangProvider";
import { useDesk } from "./useDesk";
import { fill } from "@/lib/i18n";

export function TowerDesk() {
  const { lang, copy } = useLang();
  const { state, error, refresh } = useDesk();
  if (!state) {
    return (
      <div>
        <p className="muted">{error || copy.loadingTower}</p>
        {error ? <button className="btn btn-fill mt-4" onClick={() => refresh().catch(() => undefined)}>{copy.retry}</button> : null}
      </div>
    );
  }
  const seen = state.device.lastSeen ? new Date(state.device.lastSeen).toLocaleTimeString(lang === "ar" ? "ar" : "en") : copy.never;
  return (
    <section className="desk-page">
      <p className="kicker">{copy.hardware}</p>
      <h1 className="mt-2 text-5xl">{copy.tower}</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">{copy.towerLead}</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <TowerPreview state={state} />
        <div className="grid gap-3">
          <div className="card p-5">
            <p className="text-sm text-muted">{copy.lastPoll}</p>
            <p className="mt-1 text-2xl">{seen}</p>
            <p className="mt-2 text-sm text-muted">{copy.fromDevice} {state.device.lastIp || copy.noDevice}</p>
          </div>
          <div className="card p-5">
            <h2 className="text-3xl">{copy.wiring}</h2>
            <ul className="mt-3 grid gap-2 text-sm text-muted">
              <li>{copy.wireDin}</li>
              <li>{copy.wirePower}</li>
              <li>{copy.wireGnd}</li>
              <li>{fill(copy.wireButton, { pin: state.settings.buttonPin })}</li>
              <li>{copy.wireLed}</li>
              <li>{copy.wireCap}</li>
            </ul>
          </div>
          <div className="card p-5">
            <h2 className="text-3xl">{copy.colors}</h2>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              <span className="pill pill-bad">{copy.notDone} #{state.settings.colors.todo}</span>
              <span className="pill pill-wait">{copy.inProgress} #{state.settings.colors.progress}</span>
              <span className="pill pill-good">{copy.done} #{state.settings.colors.done}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
