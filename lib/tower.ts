import os from "os";
import { renderLights } from "./lights";
import { ensureDeskTask, getToday, maybeAutoStart, todayTasks, withStore } from "./store";
import type { DeskState, StoreData } from "./types";

export function lanUrls(port = 3000) {
  const published = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
  if (published) return [published];
  const urls: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const item of list ?? []) {
      if (item.family === "IPv4" && !item.internal) urls.push(`http://${item.address}:${port}`);
    }
  }
  const rank = (url: string) => {
    if (url.includes("://192.168.")) return 0;
    if (url.includes("://10.")) return 1;
    if (/:\/\/172\.(1[6-9]|2\d|3[0-1])\./.test(url)) return 3;
    return 2;
  };
  return urls.sort((a, b) => rank(a) - rank(b));
}

export function ledColors(store: StoreData, date: string) {
  if (store.settings.mode === "lights") return renderLights(store.settings);
  const day = maybeAutoStart(store, date);
  const task = todayTasks(store, date)[0] ?? null;
  const waiting = !day.started || day.closed || !task;
  const color = waiting ? store.settings.colors.idle : store.settings.colors[task.status];
  return Array.from({ length: store.settings.ledCount }, () => color);
}

export function towerView(store: StoreData, date: string) {
  const day = maybeAutoStart(store, date);
  const task = ensureDeskTask(store);
  const status = day.items.find((item) => item.taskId === task.id)?.status ?? "todo";
  const lights = store.settings.lights;
  return {
    ok: true,
    date,
    mode: store.settings.mode,
    started: store.settings.mode === "lights" ? true : day.started && !day.closed,
    status,
    title: task.title,
    brightness: store.settings.brightness,
    pin: store.settings.ledPin,
    buttonPin: store.settings.buttonPin,
    count: store.settings.ledCount,
    effect: lights.effect,
    color: lights.color,
    color2: lights.color2,
    speed: lights.speed,
    pixels: lights.pixels,
    leds: ledColors(store, date),
  };
}

export async function deskState(): Promise<DeskState> {
  return withStore((store) => {
    const today = getToday();
    const day = maybeAutoStart(store, today);
    const tasks = todayTasks(store, today);
    const counts = {
      todo: tasks.filter((task) => task.status === "todo").length,
      progress: tasks.filter((task) => task.status === "progress").length,
      done: tasks.filter((task) => task.status === "done").length,
      total: tasks.length,
    };
    return {
      today,
      day,
      tasks,
      settings: store.settings,
      device: store.device,
      leds: ledColors(store, today),
      counts,
      lanUrls: lanUrls(),
      mode: store.settings.mode,
    };
  });
}

export function bearerToken(header: string | null) {
  if (!header) return "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : header.trim();
}
