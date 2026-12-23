"use client";

import { LightTube } from "./LightTube";
import { ModeSwitch } from "./ModeSwitch";
import { useLang } from "./LangProvider";
import { useDesk } from "./useDesk";
import { LIGHT_EFFECTS, LIGHT_SCENES } from "@/lib/lights";
import type { LightEffect } from "@/lib/types";

export function LightsDesk() {
  const { copy } = useLang();
  const { state, error, busy, refresh, send } = useDesk();
  const effectLabels: Record<LightEffect, string> = {
    solid: copy.effectSolid,
    rainbow: copy.effectRainbow,
    breath: copy.effectBreath,
    chase: copy.effectChase,
    wave: copy.effectWave,
    sparkle: copy.effectSparkle,
    gradient: copy.effectGradient,
    fire: copy.effectFire,
    paint: copy.effectPaint,
    off: copy.effectOff,
  };
  const sceneLabels = {
    glow: copy.sceneGlow,
    focus: copy.sceneFocus,
    party: copy.sceneParty,
    ember: copy.sceneEmber,
    night: copy.sceneNight,
  };

  if (!state) {
    return (
      <div>
        <p className="muted">{error || copy.loadingTower}</p>
        {error ? <button className="btn btn-fill mt-4" onClick={() => refresh().catch(() => undefined)}>{copy.retry}</button> : null}
      </div>
    );
  }

  const lights = state.settings.lights;
  const save = (body: Record<string, unknown>) => send("/api/desk/lights", { method: "PATCH", body: JSON.stringify(body) }).catch(() => undefined);

  return (
    <section className="desk-page">
      <p className="kicker">{copy.lights}</p>
      <h1 className="mt-2 text-5xl">{copy.modeLights}</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">{copy.lightsLead}</p>
      {error ? <p className="notice">{error}</p> : null}
      <div className="mt-5">
        <ModeSwitch
          mode={state.mode}
          busy={Boolean(busy)}
          onChange={(mode) => send("/api/desk/mode", { method: "PATCH", body: JSON.stringify({ mode }) }).catch(() => undefined)}
        />
      </div>
      <p className="mt-3 text-sm text-muted">{state.mode === "lights" ? copy.lightsHint : copy.flashLights}</p>
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[8rem_minmax(0,1fr)]">
        <div className="card grid place-items-center p-5">
          <LightTube
            settings={state.settings}
            paint
            onPaint={(index) => save({ pixel: index, pixelColor: lights.color })}
          />
        </div>
        <div className="grid gap-4">
          <div className="card p-5">
            <p className="label">{copy.scene}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {LIGHT_SCENES.map((scene) => (
                <button
                  key={scene.id}
                  className="btn"
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => save({ effect: scene.effect, color: scene.color, color2: scene.color2 })}
                >
                  {sceneLabels[scene.id]}
                </button>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <p className="label">{copy.effect}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {LIGHT_EFFECTS.map((effect) => (
                <button
                  key={effect}
                  className={`btn ${lights.effect === effect ? "btn-fill" : ""}`}
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => save({ effect })}
                >
                  {effectLabels[effect]}
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label>
                <span className="label">{copy.primaryColor}</span>
                <input className="field" type="color" value={`#${lights.color}`} onChange={(event) => save({ color: event.target.value })} />
              </label>
              <label>
                <span className="label">{copy.secondColor}</span>
                <input className="field" type="color" value={`#${lights.color2}`} onChange={(event) => save({ color2: event.target.value })} />
              </label>
              <label className="md:col-span-2">
                <span className="label">{copy.speed} · {lights.speed}</span>
                <input className="field" type="range" min="1" max="10" value={lights.speed} onChange={(event) => save({ speed: Number(event.target.value) })} />
              </label>
              <label className="md:col-span-2">
                <span className="label">{copy.brightness} · {state.settings.brightness}</span>
                <input
                  className="field"
                  type="range"
                  min="1"
                  max="255"
                  value={state.settings.brightness}
                  onChange={(event) => send("/api/desk/settings", { method: "PATCH", body: JSON.stringify({ brightness: Number(event.target.value) }) }).catch(() => undefined)}
                />
              </label>
            </div>
            <p className="mt-3 text-sm text-muted">{copy.paintHint}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
