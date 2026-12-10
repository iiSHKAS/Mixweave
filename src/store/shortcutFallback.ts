import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";

const STORAGE_KEY = "mixweave-shortcut-fallback";
function read(): { seen: boolean; enabled: boolean } {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return { seen: value.seen === true, enabled: value.enabled === true };
  } catch { return { seen: false, enabled: false }; }
}
function save(seen: boolean, enabled: boolean) {
  if (useShortcutFallback.getState().simulation) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ seen, enabled }));
}
interface FallbackState {
  simulation: boolean;
  startSimulation: () => void;
  seen: boolean;
  enabled: boolean;
  open: boolean;
  busy: boolean;
  active: boolean;
  error: string;
  reason: string;
  revision: number;
  failed: (reason: string) => void;
  dismiss: () => void;
  show: () => void;
  enable: () => Promise<void>;
  disable: () => void;
}
export const useShortcutFallback = create<FallbackState>((set, get) => ({
  simulation: false,
  startSimulation: () => set({ simulation: true, seen: false, enabled: false, open: false, error: "", reason: "", revision: get().revision + 1 }),
  ...read(), open: false, busy: false, active: false, error: "", reason: "", revision: 0,
  failed: (reason) => {
    const state = get();
    save(true, state.enabled);
    set({ seen: true, reason, open: state.open || !state.seen });
  },
  dismiss: () => { if (!get().busy) set({ open: false }); },
  show: () => set({ open: true, error: "" }),
  enable: async () => {
    if (get().busy) return;
    set({ busy: true, error: "" });
    try {
      await invoke("enable_input_shortcut_access");
      save(true, true);
      set({ seen: true, enabled: true, open: false, revision: get().revision + 1 });
    } catch (cause) { set({ error: String(cause) }); }
    finally { set({ busy: false }); }
  },
  disable: () => {
    save(true, false);
    set({ enabled: false, active: false, error: "" });
  },
}));
