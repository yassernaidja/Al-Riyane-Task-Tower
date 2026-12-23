export type TaskStatus = "todo" | "progress" | "done";
export type DeskMode = "tower" | "lights";
export type LightEffect = "solid" | "rainbow" | "breath" | "chase" | "wave" | "sparkle" | "gradient" | "fire" | "paint" | "off";

export type TowerColors = {
  todo: string;
  progress: string;
  done: string;
  empty: string;
  idle: string;
};

export type LightSettings = {
  effect: LightEffect;
  color: string;
  color2: string;
  speed: number;
  pixels: string[];
};

export type Settings = {
  token: string;
  ledCount: number;
  ledPin: number;
  buttonPin: number;
  brightness: number;
  colors: TowerColors;
  autoStart: boolean;
  autoStartHour: number;
  mode: DeskMode;
  lights: LightSettings;
};

export type Task = {
  id: string;
  title: string;
  notes: string;
  slot: number;
  recurring: boolean;
  date: string | null;
  createdAt: string;
};

export type DayItem = {
  taskId: string;
  status: TaskStatus;
};

export type DayRecord = {
  date: string;
  started: boolean;
  startedAt: string | null;
  closed: boolean;
  closedAt: string | null;
  items: DayItem[];
};

export type DeviceState = {
  lastSeen: string | null;
  lastIp: string | null;
};

export type StoreData = {
  settings: Settings;
  tasks: Task[];
  days: Record<string, DayRecord>;
  device: DeviceState;
};

export type TodayTask = Task & { status: TaskStatus };

export type DeskState = {
  today: string;
  day: DayRecord;
  tasks: TodayTask[];
  settings: Settings;
  device: DeviceState;
  leds: string[];
  counts: { todo: number; progress: number; done: number; total: number };
  lanUrls: string[];
  mode: DeskMode;
};
