import { randomBytes, randomUUID } from "crypto";
import { mkdir, open, readFile, rename, unlink, writeFile } from "fs/promises";
import path from "path";
import { defaultLights, nextEffect, normalizeLights } from "./lights";
import type { DayRecord, DeskMode, Settings, StoreData, Task, TaskStatus, TodayTask } from "./types";

const dataDir = path.join(process.cwd(), "data");
const storePath = path.join(dataDir, "store.json");
const backupPath = path.join(dataDir, "store.json.bak");

type StoreMemory = {
  queue: Promise<unknown>;
  data: StoreData | null;
};

const globalStore = globalThis as typeof globalThis & { __alriyaneTowerStore?: StoreMemory };

function memory(): StoreMemory {
  if (!globalStore.__alriyaneTowerStore) {
    globalStore.__alriyaneTowerStore = { queue: Promise.resolve(), data: null };
  }
  return globalStore.__alriyaneTowerStore;
}

const defaultSettings = (): Settings => ({
  token: randomBytes(18).toString("hex"),
  ledCount: 16,
  ledPin: 10,
  buttonPin: 4,
  brightness: 48,
  colors: {
    todo: "ea3d60",
    progress: "f0b429",
    done: "1f9d55",
    empty: "000000",
    idle: "593580",
  },
  autoStart: false,
  autoStartHour: 8,
  mode: "tower",
  lights: defaultLights(16),
});

function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function seedTasks(): Task[] {
  const now = new Date().toISOString();
  return [
    { id: randomUUID(), title: "Desk task", notes: "One button runs all 16 cells.", slot: 0, recurring: true, date: null, createdAt: now },
  ];
}

function emptyStore(): StoreData {
  return {
    settings: defaultSettings(),
    tasks: seedTasks(),
    days: {},
    device: { lastSeen: null, lastIp: null },
  };
}

function normalize(parsed: StoreData): StoreData {
  parsed.settings = { ...defaultSettings(), ...parsed.settings, colors: { ...defaultSettings().colors, ...parsed.settings?.colors } };
  if (!Number.isFinite(parsed.settings.buttonPin)) parsed.settings.buttonPin = 4;
  parsed.settings.mode = parsed.settings.mode === "lights" ? "lights" : "tower";
  parsed.settings.lights = normalizeLights(parsed.settings.lights, parsed.settings.ledCount);
  parsed.tasks ??= [];
  parsed.days ??= {};
  parsed.device ??= { lastSeen: null, lastIp: null };
  return parsed;
}

export function setDeskMode(store: StoreData, mode: DeskMode) {
  store.settings.mode = mode === "lights" ? "lights" : "tower";
}

export function cycleLightEffect(store: StoreData) {
  store.settings.mode = "lights";
  store.settings.lights = normalizeLights(store.settings.lights, store.settings.ledCount);
  store.settings.lights.effect = nextEffect(store.settings.lights.effect);
  return store.settings.lights.effect;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cloneStore(store: StoreData): StoreData {
  return JSON.parse(JSON.stringify(store)) as StoreData;
}

async function readJson(file: string) {
  const raw = await readFile(file, "utf8");
  if (!raw.trim()) throw new Error("empty store");
  return normalize(JSON.parse(raw) as StoreData);
}

async function readStore(): Promise<StoreData> {
  const cached = memory().data;
  if (cached) {
    const store = normalize(cloneStore(cached));
    memory().data = cloneStore(store);
    return cloneStore(store);
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const store = await readJson(storePath);
      memory().data = cloneStore(store);
      return cloneStore(store);
    } catch (error) {
      lastError = error;
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        try {
          const store = await readJson(backupPath);
          memory().data = cloneStore(store);
          return cloneStore(store);
        } catch {
          const fresh = emptyStore();
          await writeStore(fresh);
          return cloneStore(fresh);
        }
      }
      await sleep(40);
    }
  }
  try {
    const store = await readJson(backupPath);
    memory().data = cloneStore(store);
    return cloneStore(store);
  } catch {
    throw lastError instanceof Error ? lastError : new Error("Could not read the tower store");
  }
}

async function replaceFile(from: string, to: string) {
  try {
    await rename(from, to);
    return;
  } catch {
    // Windows cannot rename over an existing file.
  }
  const swapPath = `${to}.swap`;
  await unlink(swapPath).catch(() => undefined);
  try {
    await rename(to, swapPath);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") throw error;
  }
  try {
    await rename(from, to);
    await unlink(swapPath).catch(() => undefined);
  } catch (error) {
    await rename(swapPath, to).catch(() => undefined);
    throw error;
  }
}

async function writeStore(data: StoreData) {
  await mkdir(dataDir, { recursive: true });
  const payload = JSON.stringify(data, null, 2);
  JSON.parse(payload);
  const tempPath = `${storePath}.${process.pid}.${Date.now()}.tmp`;
  const handle = await open(tempPath, "w");
  try {
    await handle.writeFile(payload, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
  await replaceFile(tempPath, storePath);
  await writeFile(backupPath, payload, "utf8").catch(() => undefined);
  memory().data = cloneStore(data);
}

export function withStore<T>(fn: (store: StoreData) => Promise<T> | T, persist = true): Promise<T> {
  const slot = memory();
  const run = slot.queue.then(async () => {
    const store = await readStore();
    const before = persist ? JSON.stringify(store) : "";
    const result = await fn(store);
    if (persist && JSON.stringify(store) !== before) await writeStore(store);
    else memory().data = cloneStore(store);
    return result;
  });
  slot.queue = run.then(() => undefined, () => undefined);
  return run;
}

export function getToday() {
  return todayKey();
}

export function ensureDeskTask(store: StoreData): Task {
  const today = todayKey();
  const leftoverDay = (store.days[today]?.items.length ?? 0) > 1;
  const collapsed = store.tasks.length !== 1 || leftoverDay;
  if (store.tasks.length === 0) {
    const now = new Date().toISOString();
    store.tasks.push({ id: randomUUID(), title: "Desk task", notes: "One button runs all 16 cells.", slot: 0, recurring: true, date: null, createdAt: now });
  }
  const task = store.tasks[0];
  task.slot = 0;
  task.recurring = true;
  task.date = null;
  if (task.title === "Start the day") {
    task.title = "Desk task";
    task.notes = "One button runs all 16 cells.";
  }
  if (store.tasks.length > 1) store.tasks = [task];
  if (collapsed) {
    const day = store.days[today];
    if (day) {
      day.started = false;
      day.startedAt = null;
      day.closed = false;
      day.closedAt = null;
      day.items = [{ taskId: task.id, status: "todo" }];
    }
  }
  return task;
}

const cycle: TaskStatus[] = ["todo", "progress", "done"];

export function cycleDeskTask(store: StoreData, date: string) {
  const task = ensureDeskTask(store);
  const day = ensureDay(store, date);
  if (!day.started || day.closed) startDay(store, date);
  const current = store.days[date].items.find((item) => item.taskId === task.id)?.status ?? "todo";
  const next = cycle[(Math.max(0, cycle.indexOf(current)) + 1) % cycle.length];
  setTaskStatus(store, date, task.id, next);
  return next;
}

export function plannedTasks(store: StoreData, date: string) {
  return store.tasks
    .filter((task) => task.recurring || task.date === date)
    .sort((a, b) => a.slot - b.slot || a.title.localeCompare(b.title));
}

export function ensureDay(store: StoreData, date: string): DayRecord {
  if (!store.days[date]) {
    store.days[date] = { date, started: false, startedAt: null, closed: false, closedAt: null, items: [] };
  }
  return store.days[date];
}

export function maybeAutoStart(store: StoreData, date: string) {
  const day = ensureDay(store, date);
  if (day.started || day.closed || !store.settings.autoStart) return day;
  if (new Date().getHours() >= store.settings.autoStartHour) startDay(store, date);
  return store.days[date];
}

export function startDay(store: StoreData, date: string) {
  const day = ensureDay(store, date);
  const planned = plannedTasks(store, date);
  day.started = true;
  day.startedAt = new Date().toISOString();
  day.closed = false;
  day.closedAt = null;
  day.items = planned.map((task) => {
    const previous = day.items.find((item) => item.taskId === task.id);
    return { taskId: task.id, status: previous?.status ?? "todo" };
  });
  return day;
}

export function closeDay(store: StoreData, date: string) {
  const day = ensureDay(store, date);
  day.closed = true;
  day.closedAt = new Date().toISOString();
  return day;
}

export function todayTasks(store: StoreData, date: string): TodayTask[] {
  const task = ensureDeskTask(store);
  const day = maybeAutoStart(store, date);
  return [{
    ...task,
    status: day.items.find((item) => item.taskId === task.id)?.status ?? "todo",
  }];
}

export function setTaskStatus(store: StoreData, date: string, taskId: string, status: TaskStatus) {
  const day = ensureDay(store, date);
  if (!day.started) startDay(store, date);
  const item = store.days[date].items.find((entry) => entry.taskId === taskId);
  if (item) item.status = status;
  else store.days[date].items.push({ taskId, status });
}

export function nextSlot(store: StoreData) {
  const used = new Set(store.tasks.map((task) => task.slot));
  for (let slot = 0; slot < store.settings.ledCount; slot++) {
    if (!used.has(slot)) return slot;
  }
  return Math.min(store.tasks.length, store.settings.ledCount - 1);
}

export function cleanHex(value: string, fallback: string) {
  const hex = value.replace("#", "").trim().toLowerCase();
  return /^[0-9a-f]{6}$/.test(hex) ? hex : fallback;
}

export function touchDevice(store: StoreData, ip: string) {
  const now = Date.now();
  const last = store.device.lastSeen ? Date.parse(store.device.lastSeen) : 0;
  if (!store.device.lastSeen || now - last > 2000 || store.device.lastIp !== ip) {
    store.device.lastSeen = new Date(now).toISOString();
    store.device.lastIp = ip;
  }
}
