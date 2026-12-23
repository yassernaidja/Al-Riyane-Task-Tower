export type TaskStatus = "todo" | "progress" | "done";

export type TowerColors = {
  todo: string;
  progress: string;
  done: string;
  empty: string;
  idle: string;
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
};
