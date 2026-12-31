import { useSyncExternalStore } from "react";

const DEFAULT_UNLOCK = "2027-01-01T00:00:00+07:00";
const configured = Date.parse(process.env.NEXT_PUBLIC_UNLOCK_AT || DEFAULT_UNLOCK);
export const UNLOCK_AT = Number.isNaN(configured) ? Date.parse(DEFAULT_UNLOCK) : configured;

let current = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
  listeners.add(fn);
  timer ??= setInterval(() => {
    current = Date.now();
    listeners.forEach((l) => l());
  }, 1000);
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** The current time, ticking once a second. */
export const useNow = () =>
  useSyncExternalStore(
    subscribe,
    () => {
      if (!current || Date.now() - current > 1500) current = Date.now();
      return current;
    },
    () => 0,
  );

const never = () => () => {};
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

export function countdown(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
}

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const PASARAN = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];
export const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const HOLIDAYS = new Set(["1-1", "5-1", "6-1", "8-17", "12-25"]);

/** A tear-off calendar leaf: weekday, Javanese market day, red for holidays. */
export function leaf(y: number, m: number, d: number) {
  const t = Date.UTC(y, m - 1, d);
  const date = new Date(t);
  // 17 August 1945 was Jumat Legi.
  const since = Math.round((t - Date.UTC(1945, 7, 17)) / 864e5);
  return {
    year: date.getUTCFullYear(),
    month: BULAN[date.getUTCMonth()],
    day: date.getUTCDate(),
    weekday: HARI[date.getUTCDay()],
    pasaran: PASARAN[((since % 5) + 5) % 5],
    red: date.getUTCDay() === 0 || HOLIDAYS.has(`${date.getUTCMonth() + 1}-${date.getUTCDate()}`),
  };
}
