import { useShortcutFallback } from "../store/shortcutFallback";
import { useEffect } from "react";
import { register, unregister } from "@tauri-apps/plugin-global-shortcut";
import { invoke } from "@tauri-apps/api/core";
import { emit, listen } from "@tauri-apps/api/event";
import { useMixerStore } from "../store/mixer";
import { DEFAULT_SHORTCUTS, useShortcutSettings, type ShortcutAction } from "../store/shortcuts";
import {
  allChannelShortcutEntries,
  parseChannelShortcutActionId,
  useChannelShortcuts,
} from "../store/channelShortcuts";
import type { ShortcutOsdPayload } from "../store/shortcutOsd";
import { MASTER_BUS, MAX_MIC_GAIN, MAX_VOLUME } from "../types";
import { getVolumeCeiling } from "../store/volumeRange";
import { currentLook } from "../store/theme";
import { readOsdStyle } from "../store/osdStyle";
import { readOsdPosition } from "../store/osdPosition";
import { translate } from "../i18nCore";

/** Mirrors the Rust enum in commands::linux_shortcuts::ShortcutBackend. */
export type ShortcutBackend = "x11" | "gnome_wayland" | "unsupported";

const KNOWN_ACTIONS = new Set(Object.keys(DEFAULT_SHORTCUTS));
const CHANNEL_VOLUME_STEP = 5;

// Set from useGlobalShortcuts()'s own detect_shortcut_backend call so the
// plain dispatch functions below (outside any component, called straight
// from an event) can tell whether to also nudge the GNOME Shell extension,
// without re-detecting on every single keypress.
let lastDetectedBackend: ShortcutBackend = "x11";

function isShortcutAction(value: string): value is ShortcutAction {
  return KNOWN_ACTIONS.has(value);
}

let restartPending = false;
// Serialize native registration and teardown across React effect lifetimes.
let shortcutSetupQueue: Promise<void> = Promise.resolve();

function currentTranslation(key: Parameters<typeof translate>[1], variables: Parameters<typeof translate>[2] = {}) {
  return translate(document.documentElement.lang || "en", key, variables);
}

export function restartApplication() {
  if (restartPending) return;
  restartPending = true;
  void invoke("restart_app").catch((cause) => {
    restartPending = false;
    useMixerStore.setState({ error: currentTranslation("errors.restartFailed", { cause: String(cause) }) });
  });
}

function steppedVolume(current: number, kind: "volume_up" | "volume_down", max: number): number {
  const delta = kind === "volume_up" ? CHANNEL_VOLUME_STEP : -CHANNEL_VOLUME_STEP;
  return Math.max(0, Math.min(max, current + delta));
}

function busDisplayLabel(bus: { name: string; label: string }): string {
  return bus.name === MASTER_BUS ? currentTranslation("mixer.group.master") : bus.label;
}

/** The X11 and layer-shell overlays listen for this event. GNOME on Wayland
 * draws through the Shell extension once GNOME has loaded it. */
export function showOsd(payload: ShortcutOsdPayload) {
  if (!useMixerStore.getState().overlayEnabled) return;
  void emit("shortcut-osd", payload);
  if (lastDetectedBackend === "gnome_wayland") {
    void invoke("show_gnome_osd", {
      label: payload.label,
      volumePercent: payload.volumePercent,
      max: payload.max,
      muted: payload.muted,
      theme: currentLook() === "dark" ? "dark" : "light",
      style: readOsdStyle(),
      position: readOsdPosition(),
    }).catch(() => {});
  }
}

/** The popover behind the same "keyboard" button is shared by regular
 * channels, buses (Master and custom mixes), and mic strips - each backed
 * by a different slice of the mixer store, so dispatch has to check all
 * three by name rather than assuming "channel" means a playback channel.
 * A "stream_*" kind (Streamer Mode's independent Stream lane - see
 * `ChannelShortcutKind`) always resolves to the exact same channel/mic by
 * name, just acting on its Stream fields instead of its Personal ones; no
 * bus ever produces one (Master's Stream lane has no shortcuts button of
 * its own - "listen" there already covers every mic automatically), so the
 * bus branch is left as plain Personal-only. */
function runChannelShortcut(action: string): boolean {
  const parsed = parseChannelShortcutActionId(action);
  if (!parsed) return false;
  const mixer = useMixerStore.getState();
  const stream = parsed.kind.startsWith("stream_");
  const baseKind = (stream ? parsed.kind.slice("stream_".length) : parsed.kind) as
    | "mute"
    | "volume_up"
    | "volume_down";
  const osdLabel = (base: string) => (stream ? `${base} • ${currentTranslation("streamer.stream")}` : base);

  const channel = mixer.channels.find((candidate) => candidate.name === parsed.channel);
  if (channel) {
    let muted = stream ? channel.stream_send_muted : channel.muted;
    let volumePercent = stream ? channel.stream_send_volume_percent : channel.volume_percent;
    if (baseKind === "mute") {
      muted = !muted;
      if (stream) void mixer.toggleChannelStreamMute(channel.name, muted);
      else void mixer.toggleMute(channel.name, muted);
    } else {
      volumePercent = steppedVolume(volumePercent, baseKind, getVolumeCeiling(channel.name, MAX_VOLUME));
      if (stream) void mixer.setChannelStreamVolume(channel.name, volumePercent);
      else void mixer.setChannelVolume(channel.name, volumePercent);
    }
    showOsd({ label: osdLabel(channel.label), volumePercent, max: getVolumeCeiling(channel.name, MAX_VOLUME), muted });
    return true;
  }

  const bus = mixer.buses.find((candidate) => candidate.name === parsed.channel);
  if (bus) {
    let muted = bus.muted;
    let volumePercent = bus.volume_percent;
    if (baseKind === "mute") {
      muted = !muted;
      void mixer.setBusMute(bus.name, muted);
    } else {
      volumePercent = steppedVolume(volumePercent, baseKind, getVolumeCeiling(bus.name, MAX_VOLUME));
      void mixer.setBusVolume(bus.name, volumePercent);
    }
    showOsd({ label: busDisplayLabel(bus), volumePercent, max: getVolumeCeiling(bus.name, MAX_VOLUME), muted });
    return true;
  }

  const mic = mixer.micConfigs.find((candidate) => candidate.node_name === parsed.channel);
  if (mic) {
    let muted = stream ? mic.stream_send_muted : mic.muted;
    let volumePercent = stream ? mic.stream_send_gain_percent : mic.gain_percent;
    if (baseKind === "mute") {
      muted = !muted;
      void mixer.setMicChannelConfig(mic.node_name, stream ? { stream_send_muted: muted } : { muted });
    } else {
      volumePercent = steppedVolume(volumePercent, baseKind, getVolumeCeiling(mic.node_name, MAX_MIC_GAIN));
      void mixer.setMicChannelConfig(
        mic.node_name,
        stream ? { stream_send_gain_percent: volumePercent } : { gain_percent: volumePercent },
      );
    }
    showOsd({ label: osdLabel(mic.output_label), volumePercent, max: getVolumeCeiling(mic.node_name, MAX_MIC_GAIN), muted });
    return true;
  }

  return true;
}

function runShortcut(action: string) {
  if (runChannelShortcut(action)) return;
  if (!isShortcutAction(action)) return;

  if (action === "restart_app") {
    restartApplication();
    return;
  }
  const mixer = useMixerStore.getState();
  if (action === "toggle_mic") {
    if (mixer.micConfig) {
      const muted = !mixer.micConfig.muted;
      void mixer.setMicConfig({ muted });
      showOsd({
        label: mixer.micConfig.output_label,
        volumePercent: mixer.micConfig.gain_percent,
        max: getVolumeCeiling(mixer.micConfig.node_name, MAX_MIC_GAIN),
        muted,
      });
    }
    return;
  }

  const name = action === "toggle_game" ? "sink_game" : "sink_chat";
  const channel = mixer.channels.find((candidate) => candidate.name === name);
  if (channel) {
    const muted = !channel.muted;
    void mixer.toggleMute(channel.name, muted);
    showOsd({ label: channel.label, volumePercent: channel.volume_percent, max: getVolumeCeiling(channel.name, MAX_VOLUME), muted });
  }
}

export function useGlobalShortcuts() {
  const fallbackEnabled = useShortcutFallback((state) => state.enabled);
  const fallbackRevision = useShortcutFallback((state) => state.revision);
  const enabled = useShortcutSettings((state) => state.enabled);
  const bindings = useShortcutSettings((state) => state.bindings);
  const channelBindings = useChannelShortcuts((state) => state.byChannel);

  // API changes use the same OSD path, independently of shortcut enablement.
  // Backend values are already validated and committed; no stale store read.
  useEffect(() => {
    let disposed = false;
    const backend = invoke<ShortcutBackend>("detect_shortcut_backend").catch(
      (): ShortcutBackend => "unsupported",
    );
    type ApiOsdPayload = ShortcutOsdPayload & { id: string | null; stream: boolean };
    const unlisten = listen<ApiOsdPayload>("local-api-osd", (event) => {
      void backend.then((detected) => {
        if (disposed) return;
        lastDetectedBackend = detected;
        const notice = event.payload;
        const baseLabel = notice.id === MASTER_BUS
          ? currentTranslation("mixer.group.master") : notice.label;
        const label = notice.stream
          ? `${baseLabel} • ${currentTranslation("streamer.stream")}` : baseLabel;
        const max = notice.id && notice.volumePercent <= 100
          ? getVolumeCeiling(notice.id, notice.max) : notice.max;
        showOsd({ label, volumePercent: notice.volumePercent, max, muted: notice.muted });
      });
    });
    return () => {
      disposed = true;
      void unlisten.then((fn) => fn());
    };
  }, []);

  // GNOME calls our single-instance D-Bus endpoint directly; its callback
  // relays the action as a "mixweave://shortcut" event (see lib.rs).
  // The full binary is launched only if the direct relay is unavailable.
  useEffect(() => {
    let disposed = false;
    let disposeListener: (() => void) | undefined;
    void listen<string>("mixweave://shortcut", (event) => {
      if (!useShortcutSettings.getState().enabled || useShortcutFallback.getState().enabled) return;
      runShortcut(event.payload);
    }).then((unlisten) => {
      if (disposed) unlisten();
      else disposeListener = unlisten;
    });
    return () => {
      disposed = true;
      disposeListener?.();
    };
  }, []);

  // The alternative uses a distinct event so late events from a stopped
  // listener cannot run after it has been disabled.
  useEffect(() => {
    const action = listen<string>("mixweave://input-shortcut", (event) => {
      if (useShortcutSettings.getState().enabled && useShortcutFallback.getState().enabled) {
        runShortcut(event.payload);
      }
    });
    const availability = listen<boolean>("input-shortcuts-available", (event) => {
      if (useShortcutFallback.getState().enabled) {
        useShortcutFallback.setState({ active: event.payload,
          error: event.payload ? "" : currentTranslation("shortcuts.fallback.disconnected") });
      }
    });
    return () => { void action.then((fn) => fn()); void availability.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    let disposed = false;
    const registered: string[] = [];
    const setup = async () => {
      if (disposed) return;
      const backend = await invoke<ShortcutBackend>("detect_shortcut_backend").catch(
        (): ShortcutBackend => "unsupported",
      );
      const simulated = await invoke<boolean>("shortcut_failure_simulated").catch(() => false);
      if (disposed) return;
      if (simulated && !useShortcutFallback.getState().simulation) {
        // Start fresh for this test session without overwriting real consent.
        useShortcutFallback.getState().startSimulation();
        return;
      }
      lastDetectedBackend = backend;
      await invoke("sync_input_shortcuts", { enabled: false, bindings: {} });
      useShortcutFallback.setState({ active: false });
      const entries: [string, string][] = [
        ...(Object.entries(bindings) as [ShortcutAction, string][]).filter(([, shortcut]) => shortcut.length > 0),
        ...allChannelShortcutEntries(channelBindings),
      ];
      const normalized = entries.map(([, shortcut]) => shortcut.toLowerCase());
      const duplicates = new Set(normalized).size !== normalized.length;
      if (backend === "gnome_wayland" && (!enabled || fallbackEnabled || simulated || entries.length === 0 || duplicates)) {
        // Clear only when leaving the native path. Removing and immediately
        // recreating the same dconf paths races GNOME's async key-grab updates.
        await invoke("sync_gnome_shortcuts", { enabled: false, bindings: {} });
      }
      if (disposed || !enabled || entries.length === 0) return;
      if (duplicates) {
        useMixerStore.setState({ error: currentTranslation("errors.shortcutsDuplicate") });
        return;
      }
      if (fallbackEnabled) {
        try {
          await invoke("sync_input_shortcuts", { enabled: true, bindings: Object.fromEntries(entries) });
          if (!disposed) useShortcutFallback.setState({ active: true, error: "" });
        } catch (cause) {
          if (!disposed) useShortcutFallback.setState({ active: false, error: String(cause), open: true });
        }
        return;
      }
      if (simulated) {
        useShortcutFallback.getState().failed(currentTranslation("shortcuts.fallback.simulated"));
        return;
      }
      if (backend === "unsupported") {
        // XWayland registration can succeed but is focus-only. Its success
        // does not demonstrate compositor-wide shortcuts on this desktop.
        useShortcutFallback.getState().failed(currentTranslation("shortcuts.fallback.unsupported"));
        return;
      }
      if (backend === "gnome_wayland") {
        try {
          await invoke("sync_gnome_shortcuts", { enabled: true, bindings: Object.fromEntries(entries) });
        } catch (cause) {
          if (!disposed) useShortcutFallback.getState().failed(String(cause));
        }
        return;
      }
      const failed: string[] = [];
      for (const [action, shortcut] of entries) {
        if (disposed) break;
        try {
          await register(shortcut, (event) => {
            if (!disposed && useShortcutSettings.getState().enabled && event.state === "Pressed") runShortcut(action);
          });
          registered.push(shortcut);
        } catch { failed.push(shortcut); }
      }
      if (!disposed && failed.length > 0) {
        useShortcutFallback.getState().failed(currentTranslation("errors.shortcutsRegistration", { shortcuts: failed.join(", ") }));
      }
    };
    shortcutSetupQueue = shortcutSetupQueue.then(setup).catch((cause) => {
      if (!disposed && enabled) {
        if (fallbackEnabled) useShortcutFallback.setState({ active: false, error: String(cause), open: true });
        else useShortcutFallback.getState().failed(String(cause));
      }
    });
    return () => {
      disposed = true;
      shortcutSetupQueue = shortcutSetupQueue.then(async () => {
        if (registered.length > 0) await unregister(registered).catch(() => {});
        await invoke("sync_input_shortcuts", { enabled: false, bindings: {} }).catch(() => {});
        useShortcutFallback.setState({ active: false });
      });
    };
  }, [enabled, bindings, channelBindings, fallbackEnabled, fallbackRevision]);
}
