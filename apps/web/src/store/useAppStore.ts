import { create } from "zustand";
import type { Difficulty, ResultRecord, StopOnError, TestConfig } from "@typeflow/shared";
import type { AccountUser } from "../api/client";

export type ThemeName = "midnight" | "paper-light" | "nord" | "dracula" | "forest" | "sunset" | "ocean" | "mono-dark" | "mono-light" | "cyber";
type AppState = {
  config: TestConfig;
  theme: ThemeName;
  font: string;
  results: ResultRecord[];
  user: AccountUser | null;
  setConfig: (config: Partial<TestConfig>) => void;
  setTheme: (theme: ThemeName) => void;
  setFont: (font: string) => void;
  addResult: (result: ResultRecord) => void;
  setUser: (user: AccountUser | null) => void;
};
const defaults: TestConfig = { mode: "time", amount: 15, punctuation: false, numbers: false, capitalization: false, difficulty: "normal" as Difficulty, stopOnError: "off" as StopOnError, language: "english" };

function readResults(): ResultRecord[] {
  try { return JSON.parse(localStorage.getItem("typeflow-results") ?? "[]") as ResultRecord[]; }
  catch { return []; }
}

export const useAppStore = create<AppState>((set) => ({
  config: { ...defaults, ...(JSON.parse(localStorage.getItem("typeflow-config") ?? "{}") as Partial<TestConfig>) },
  theme: (localStorage.getItem("typeflow-theme") as ThemeName) ?? "midnight",
  font: localStorage.getItem("typeflow-font") ?? "JetBrains Mono",
  results: readResults(),
  user: null,
  setConfig: (patch) => set((state) => {
    const config = { ...state.config, ...patch };
    localStorage.setItem("typeflow-config", JSON.stringify(config));
    return { config };
  }),
  setTheme: (theme) => { localStorage.setItem("typeflow-theme", theme); set({ theme }); },
  setFont: (font) => { localStorage.setItem("typeflow-font", font); set({ font }); },
  addResult: (result) => set((state) => {
    const results = [result, ...state.results].slice(0, 500);
    localStorage.setItem("typeflow-results", JSON.stringify(results));
    return { results };
  }),
  setUser: (user) => set({ user })
}));
