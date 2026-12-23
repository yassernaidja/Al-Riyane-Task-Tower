"use client";

import { FormEvent, useEffect, useState } from "react";
import { useLang } from "./LangProvider";
import { useDesk } from "./useDesk";

export function SettingsDesk() {
  const { copy } = useLang();
  const { state, error, busy, refresh, send } = useDesk();
  const [ledCount, setLedCount] = useState("16");
  const [ledPin, setLedPin] = useState("10");
  const [buttonPin, setButtonPin] = useState("4");
  const [brightness, setBrightness] = useState("48");
  const [autoStart, setAutoStart] = useState(false);
  const [autoStartHour, setAutoStartHour] = useState("8");
  const [todo, setTodo] = useState("ea3d60");
  const [progress, setProgress] = useState("f0b429");
  const [done, setDone] = useState("1f9d55");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!state || ready) return;
    setLedCount(String(state.settings.ledCount));
    setLedPin(String(state.settings.ledPin));
    setButtonPin(String(state.settings.buttonPin ?? 4));
    setBrightness(String(state.settings.brightness));
    setAutoStart(state.settings.autoStart);
    setAutoStartHour(String(state.settings.autoStartHour));
    setTodo(state.settings.colors.todo);
    setProgress(state.settings.colors.progress);
    setDone(state.settings.colors.done);
    setReady(true);
  }, [state, ready]);

  if (!state) {
    return (
      <div>
        <p className="muted">{error || copy.loadingSettings}</p>
        {error ? <button className="btn btn-fill mt-4" onClick={() => refresh().catch(() => undefined)}>{copy.retry}</button> : null}
      </div>
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await send("/api/desk/settings", {
      method: "PATCH",
      body: JSON.stringify({
        ledCount: Number(ledCount),
        ledPin: Number(ledPin),
        buttonPin: Number(buttonPin),
        brightness: Number(brightness),
        autoStart,
        autoStartHour: Number(autoStartHour),
        colors: { todo, progress, done },
      }),
    }).catch(() => undefined);
  }

  return (
    <section className="desk-page">
      <p className="kicker">{copy.tower}</p>
      <h1 className="mt-2 text-5xl">{copy.settings}</h1>
      {error ? <p className="notice">{error}</p> : null}
      <form className="card mt-6 grid gap-3 p-5 md:grid-cols-2" onSubmit={onSubmit}>
        <label><span className="label">{copy.ledCount}</span><input className="field" value={ledCount} onChange={(event) => setLedCount(event.target.value)} /></label>
        <label><span className="label">{copy.dataPin}</span><input className="field" value={ledPin} onChange={(event) => setLedPin(event.target.value)} /></label>
        <label><span className="label">{copy.buttonPin}</span><input className="field" value={buttonPin} onChange={(event) => setButtonPin(event.target.value)} /></label>
        <label><span className="label">{copy.brightness}</span><input className="field" value={brightness} onChange={(event) => setBrightness(event.target.value)} /></label>
        <label><span className="label">{copy.autoStartHour}</span><input className="field" value={autoStartHour} onChange={(event) => setAutoStartHour(event.target.value)} /></label>
        <label><span className="label">{copy.todoColor}</span><input className="field mono" value={todo} onChange={(event) => setTodo(event.target.value)} /></label>
        <label><span className="label">{copy.progressColor}</span><input className="field mono" value={progress} onChange={(event) => setProgress(event.target.value)} /></label>
        <label><span className="label">{copy.doneColor}</span><input className="field mono" value={done} onChange={(event) => setDone(event.target.value)} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={autoStart} onChange={(event) => setAutoStart(event.target.checked)} /> {copy.autoStart}</label>
        <div className="md:col-span-2 flex flex-wrap gap-3">
          <button className="btn btn-fill" type="submit" disabled={Boolean(busy)}>{copy.saveSettings}</button>
          <button className="btn" type="button" disabled={Boolean(busy)} onClick={() => send("/api/desk/settings", { method: "PATCH", body: JSON.stringify({ rotateToken: true }) }).catch(() => undefined)}>{copy.newToken}</button>
        </div>
      </form>
      <div className="card mt-4 p-5">
        <p className="label">{copy.apiToken}</p>
        <p className="mono break-all">{state.settings.token}</p>
        <p className="mt-3 text-sm text-muted">{copy.lanAddress}: {state.lanUrls[0] || copy.connectWifi}</p>
      </div>
    </section>
  );
}
