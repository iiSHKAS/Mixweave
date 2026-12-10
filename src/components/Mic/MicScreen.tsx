import { useEffect, useMemo, useState } from "react";
import { useMixerStore } from "../../store/mixer";
import { MAX_MIC_GAIN, MIC_LEVEL_KEY, MIC_DSP_DEFAULTS } from "../../types";
import { useVolumeCeiling } from "../../store/volumeRange";
import { VolumeRangeToggle } from "../VolumeRangeToggle";
import { ProcessingHead } from "../ProcessingHead";
import { DspSlider } from "./DspSlider";
import { HSlider } from "../AppList/HSlider";
import { Ms } from "../Icons";
import { MenuItem } from "../MenuItem";
import { Popover } from "../Popover";
import { Toggle } from "../Toggle";
import { ProcessingInfo } from "../ProcessingInfo";
import { MicPresetMenu } from "./MicPresetMenu";
import { AudioTestControls } from "../AudioTestControls";
import { MicEqEditor } from "./MicEqEditor";
import { Modal } from "../Modal";
import { ConfirmModal } from "../ConfirmModal";
import { useI18n } from "../../i18n";
import { deviceLabels } from "../../lib/deviceLabels";
import { DeviceChoiceLabel } from "../DeviceChoiceLabel";

export function MicScreen() {
  const { t } = useI18n();
  const micConfigs = useMixerStore((s) => s.micConfigs);
  const selectedMicNode = useMixerStore((s) => s.selectedMicNode);
  const multipleMics = useMixerStore((s) => s.multipleMics);
  const addingMic = useMixerStore((s) => s.micCreationOpen);
  const setAddingMic = useMixerStore((s) => s.setMicCreationOpen);
  const selectMic = useMixerStore((s) => s.selectMic);
  const activeProfile = useMixerStore((s) => s.activeProfile);
  const inputDevices = useMixerStore((s) => s.inputDevices);
  const inputLabels = useMemo(() => deviceLabels(inputDevices), [inputDevices]);
  const setMicChannelConfig = useMixerStore((s) => s.setMicChannelConfig);
  const addMicChannel = useMixerStore((s) => s.addMicChannel);
  const removeMicChannel = useMixerStore((s) => s.removeMicChannel);
  const micConfig = micConfigs.find((mic) => mic.node_name === selectedMicNode)
    ?? micConfigs.find((mic) => mic.node_name === MIC_LEVEL_KEY)
    ?? null;
  const micNode = micConfig?.node_name ?? MIC_LEVEL_KEY;
  const gainCeiling = useVolumeCeiling(micNode, MAX_MIC_GAIN);
  const updateMic = (patch: Partial<NonNullable<typeof micConfig>>) => setMicChannelConfig(micNode, patch);
  const listening = useMixerStore((s) => s.monitors[micNode] ?? false);
  const toggleMonitor = useMixerStore((s) => s.toggleMonitor);
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [channelOpen, setChannelOpen] = useState(false);
  const [newDeviceOpen, setNewDeviceOpen] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [deletingMic, setDeletingMic] = useState(false);
  const [newMicName, setNewMicName] = useState("");
  const [newMicDevice, setNewMicDevice] = useState<string | null>(null);
  const [copyFrom, setCopyFrom] = useState<string | null>(null);
  useEffect(() => () => setAddingMic(false), [setAddingMic]);
  if (!micConfig) {
    return (
      <div className="content">
        <div className="empty-hint" style={{ margin: "auto" }}>
          {t("microphone.loading")}
        </div>
      </div>
    );
  }

  const currentDevice = inputDevices.find((d) => d.name === micConfig.input_device);
  const deviceLabel =
    micConfig.input_device === null
      ? t("common.systemDefault")
      : (inputLabels.get(micConfig.input_device) ?? micConfig.input_device);

  return (
    <div className="content channel-page mic-content strip-accent-mic">
      <div className="screen-head channel-screen-head mic-screen-head">
        <div className="channel-heading-icon">
          <Ms name="mic" />
        </div>
        <div className="head-copy">
          <h1>{t("microphone.title")}</h1>
          <p className="head-sub">{t("microphone.subtitle")}</p>
        </div>
        {multipleMics && (
          <div className="mic-channel-picker">
            <div style={{ position: "relative" }}>
              <button type="button" className="select mic-channel-select" onClick={() => setChannelOpen((open) => !open)}>
                <span>{micConfig.output_label}</span>
                <Ms name="expand_more" />
              </button>
              <Popover open={channelOpen} onClose={() => setChannelOpen(false)} side="bottom" align="start">
                {micConfigs.map((mic, index) => (
                  <MenuItem
                    key={mic.node_name}
                    selected={mic.node_name === micNode}
                    showCheck
                    onClick={() => {
                      selectMic(mic.node_name);
                      setChannelOpen(false);
                    }}
                  >
                    {mic.output_label}{index === 0 ? ` · ${t("microphone.primary")}` : ""}
                  </MenuItem>
                ))}
              </Popover>
            </div>
            <button type="button" className="select mic-channel-action" onClick={() => setAddingMic(true)} title={t("microphone.addChannel")}>
              <Ms name="add" />
            </button>
            {micNode !== MIC_LEVEL_KEY && (
              <button type="button" className="select mic-channel-action" onClick={() => setDeletingMic(true)} title={t("microphone.deleteChannel")}>
                <Ms name="delete" />
              </button>
            )}
          </div>
        )}
        <div className="screen-head-actions">
          <div
            className="mic-head-enable"
            title={t("microphone.enableForProfile", { profile: activeProfile ?? t("microphone.currentProfile") })}
          >
            <span>{t("microphone.processed")}</span>
            <Toggle
              on={micConfig.enabled}
              onClick={() => {
                if (micConfig.enabled && listening) void toggleMonitor(micNode);
                setDeviceOpen(false);
                void updateMic({ enabled: !micConfig.enabled });
              }}
            />
          </div>
          <div className={`mic-live-actions${micConfig.enabled ? "" : " disabled"}`}>
            <button
              type="button"
              className={"select channel-head-control" + (micConfig.muted ? " channel-action-danger" : "")}
              disabled={!micConfig.enabled}
              onClick={() => void updateMic({ muted: !micConfig.muted })}
            >
              <Ms name={micConfig.muted ? "mic_off" : "mic"} />
              {t(micConfig.muted ? "channel.muted" : "channel.mute")}
            </button>
            <button
              type="button"
              className={"select channel-head-control" + (listening ? " on-mon" : "")}
              disabled={!micConfig.enabled}
              aria-pressed={listening}
              title={t("microphone.listenHint")}
              onClick={() => void toggleMonitor(micNode)}
            >
              <Ms name="headphones" />
              {t(listening ? "channel.listening" : "channel.listen")}
            </button>
            <AudioTestControls kind="mic" nodeName={micNode} />
          </div>
        </div>
      </div>
      <div className="screen-scroll channel-scroll">
        <div className={micConfig.enabled ? undefined : "mic-disabled"}>
            <div className="section-label">{t("microphone.input.section")}</div>
            <div className="card channel-controls-card mic-controls-card">
              <div className="channel-control-block channel-preset-control">
                <div className="control-label">{t("microphone.preset")}</div>
                <MicPresetMenu
                  config={micConfig}
                  onApply={(patch) => void updateMic(patch)}
                />
              </div>
              <div className="channel-control-block mic-summary-gain-control">
                <div className="control-label-row">
                  <div className="control-label">{t("microphone.gain")}</div>
                  <VolumeRangeToggle id={micNode} compact />
                </div>
                <div className="mic-summary-gain">
                  <HSlider
                    value={micConfig.gain_percent}
                    max={gainCeiling}
                    ariaLabel={t("microphone.gainLabel", { microphone: micConfig.output_label })}
                    onChange={(v) => void updateMic({ gain_percent: v })}
                  />
                </div>
              </div>
              <div className="channel-control-block mic-input-control">
                <div className="control-label">{t("microphone.device")}</div>
                <div className="mic-input-picker">
                  <button type="button" className="select mic-device-select" onClick={() => setDeviceOpen((o) => !o)}>
                    <Ms name="settings_voice" />
                    <span className="mic-device-name" title={currentDevice?.description}>{deviceLabel}</span>
                    <Ms name="expand_more" />
                  </button>
                  <Popover
                    open={deviceOpen}
                    onClose={() => setDeviceOpen(false)}
                    side="bottom"
                    align="start"
                  >
                    <MenuItem
                      icon="mic"
                      selected={micConfig.input_device === null}
                      onClick={() => {
                        void updateMic({ input_device: null });
                        setDeviceOpen(false);
                      }}
                    >
                      {t("common.systemDefault")}
                    </MenuItem>
                    {inputDevices.map((d) => (
                      <MenuItem
                        key={d.name}
                        className="device-choice"
                        title={d.description}
                        icon="mic"
                        selected={d.name === micConfig.input_device}
                        onClick={() => {
                          void updateMic({ input_device: d.name });
                          setDeviceOpen(false);
                        }}
                      >
                        <DeviceChoiceLabel device={d} label={inputLabels.get(d.name)} />
                      </MenuItem>
                    ))}
                  </Popover>
                </div>
              </div>
              <div className="channel-control-block mic-name-control">
                <div className="control-label">{t("microphone.name")}</div>
                <input
                  className="menu-input"
                  value={micConfig.output_label}
                  maxLength={32}
                  title={t("microphone.nameHint")}
                  onChange={(e) => void updateMic({ output_label: e.target.value })}
                />
              </div>
            </div>

            <div className="card channel-eq-card mic-eq-card">
              <MicEqEditor
                config={micConfig}
                onApply={(patch) => void updateMic(patch)}
              />
            </div>

            <div className="section-label">{t("microphone.processing.section")}</div>
            <div className="mic-clean-grid">
              <div className="card mic-processing-card">
                <ProcessingHead
                  icon="noise_aware"
                  title={t("microphone.denoise.title")}
                  info={<ProcessingInfo label={t("microphone.denoise.title")} text={t("microphone.denoise.info")} />}
                  on={micConfig.denoise_enabled}
                  onToggle={() => void updateMic({ denoise_enabled: !micConfig.denoise_enabled })}
                />
                <DspSlider
                  label={t("microphone.denoise.strength")}
                  min={0}
                  max={100}
                  step={5}
                  unit="%"
                  value={micConfig.denoise_strength_percent}
                  defaultValue={MIC_DSP_DEFAULTS.denoise_strength_percent}
                  disabled={!micConfig.denoise_enabled}
                  onChange={(v) => void updateMic({ denoise_strength_percent: v })}
                />
              </div>
              <div className="card mic-processing-card">
                <ProcessingHead
                  icon="speaker"
                  title={t("microphone.echo.title")}
                  info={<ProcessingInfo label={t("microphone.echo.title")} text={t("microphone.echo.info")} />}
                  on={micConfig.echo_cancel_enabled}
                  onToggle={() => void updateMic({ echo_cancel_enabled: !micConfig.echo_cancel_enabled })}
                />
                <div className="rsub">{t("microphone.echo.hint")}</div>
              </div>
            </div>
            <div className="mic-processing-grid">
              <div className="card mic-processing-card">
                <ProcessingHead
                  icon="noise_control_off"
                  title={t("processing.noiseGate")}
                  info={<ProcessingInfo label={t("processing.noiseGate")} text={t("microphone.gate.info")} />}
                  on={micConfig.gate_enabled}
                  onToggle={() => void updateMic({ gate_enabled: !micConfig.gate_enabled })}
                />
                <DspSlider
                  label={t("processing.threshold")}
                  min={-80}
                  max={-10}
                  step={1}
                  unit=" dB"
                  value={micConfig.gate_threshold_db}
                  defaultValue={MIC_DSP_DEFAULTS.gate_threshold_db}
                  disabled={!micConfig.gate_enabled}
                  onChange={(v) => void updateMic({ gate_threshold_db: v })}
                />
              </div>

              <div className="card mic-processing-card">
                <ProcessingHead
                  icon="compress"
                  title={t("processing.compressor")}
                  info={<ProcessingInfo label={t("processing.compressor")} text={t("microphone.compressor.info")} />}
                  on={micConfig.comp_enabled}
                  onToggle={() => void updateMic({ comp_enabled: !micConfig.comp_enabled })}
                />
                <DspSlider
                  label={t("processing.threshold")}
                  min={-60}
                  max={0}
                  step={1}
                  unit=" dB"
                  value={micConfig.comp_threshold_db}
                  defaultValue={MIC_DSP_DEFAULTS.comp_threshold_db}
                  disabled={!micConfig.comp_enabled}
                  onChange={(v) => void updateMic({ comp_threshold_db: v })}
                />
                <DspSlider
                  label={t("microphone.ratio")}
                  min={1}
                  max={10}
                  step={0.5}
                  unit=":1"
                  value={micConfig.comp_ratio}
                  defaultValue={MIC_DSP_DEFAULTS.comp_ratio}
                  disabled={!micConfig.comp_enabled}
                  onChange={(v) => void updateMic({ comp_ratio: v })}
                />
              </div>

              <div className="card mic-processing-card">
                <ProcessingHead
                  icon="vertical_align_top"
                  title={t("processing.limiter")}
                  info={<ProcessingInfo label={t("processing.limiter")} text={t("microphone.limiter.info")} />}
                  on={micConfig.limiter_enabled}
                  onToggle={() => void updateMic({ limiter_enabled: !micConfig.limiter_enabled })}
                />
                <DspSlider
                  label={t("processing.ceiling")}
                  min={-12}
                  max={0}
                  step={0.5}
                  unit=" dB"
                  value={micConfig.limiter_ceiling_db}
                  defaultValue={MIC_DSP_DEFAULTS.limiter_ceiling_db}
                  disabled={!micConfig.limiter_enabled}
                  onChange={(v) => void updateMic({ limiter_ceiling_db: v })}
                />
              </div>
            </div>

        </div>
      </div>

      <Modal
        open={addingMic}
        onClose={() => {
          setAddingMic(false);
          setNewDeviceOpen(false);
          setCopyOpen(false);
        }}
        title={t("microphone.create.title")}
      >
        <p className="modal-text">
          {t("microphone.create.body")}
        </p>
        <label className="modal-label" htmlFor="new-mic-name">{t("microphone.create.name")}</label>
        <input
          id="new-mic-name"
          className="menu-input"
          value={newMicName}
          maxLength={32}
          autoFocus
          placeholder={t("microphone.create.placeholder")}
          onChange={(event) => setNewMicName(event.target.value)}
        />
        <label className="modal-label" htmlFor="new-mic-device">{t("microphone.create.device")}</label>
        <div className="mic-create-picker">
          <button type="button" id="new-mic-device" className="select mic-create-select" onClick={() => setNewDeviceOpen((open) => !open)}>
            <span>{newMicDevice === null ? t("common.systemDefault") : inputLabels.get(newMicDevice) ?? newMicDevice}</span>
            <Ms name="expand_more" />
          </button>
          <Popover open={newDeviceOpen} onClose={() => setNewDeviceOpen(false)} side="bottom" align="start">
            <MenuItem selected={newMicDevice === null} showCheck onClick={() => { setNewMicDevice(null); setNewDeviceOpen(false); }}>{t("common.systemDefault")}</MenuItem>
            {inputDevices.map((device) => (
              <MenuItem key={device.name} className="device-choice" title={device.description} selected={newMicDevice === device.name} showCheck onClick={() => { setNewMicDevice(device.name); setNewDeviceOpen(false); }}>
                <DeviceChoiceLabel device={device} label={inputLabels.get(device.name)} />
              </MenuItem>
            ))}
          </Popover>
        </div>
        <label className="modal-label" htmlFor="new-mic-copy">{t("microphone.create.processing")}</label>
        <div className="mic-create-picker">
          <button type="button" id="new-mic-copy" className="select mic-create-select" onClick={() => setCopyOpen((open) => !open)}>
            <span>{copyFrom === null ? t("microphone.create.fresh") : t("microphone.create.copy", { microphone: micConfigs.find((mic) => mic.node_name === copyFrom)?.output_label ?? t("microphone.create.generic") })}</span>
            <Ms name="expand_more" />
          </button>
          <Popover open={copyOpen} onClose={() => setCopyOpen(false)} side="bottom" align="start">
            <MenuItem selected={copyFrom === null} showCheck onClick={() => { setCopyFrom(null); setCopyOpen(false); }}>{t("microphone.create.fresh")}</MenuItem>
            {micConfigs.map((mic) => (
              <MenuItem key={mic.node_name} selected={copyFrom === mic.node_name} showCheck onClick={() => { setCopyFrom(mic.node_name); setCopyOpen(false); }}>
                {t("microphone.create.copy", { microphone: mic.output_label })}
              </MenuItem>
            ))}
          </Popover>
        </div>
        <div className="modal-btns">
          <button
            type="button"
            className="modal-btn primary"
            disabled={!newMicName.trim()}
            onClick={() => {
              void addMicChannel(newMicName, newMicDevice, copyFrom);
              setAddingMic(false);
              setNewDeviceOpen(false);
              setCopyOpen(false);
              setNewMicName("");
              setCopyFrom(null);
            }}
          >
            {t("microphone.create.action")}
          </button>
          <button type="button" className="modal-btn" onClick={() => { setAddingMic(false); setNewDeviceOpen(false); setCopyOpen(false); }}>{t("common.action.cancel")}</button>
        </div>
      </Modal>

      <ConfirmModal
        open={deletingMic}
        onClose={() => setDeletingMic(false)}
        title={t("microphone.delete.title", { microphone: micConfig.output_label })}
        confirmLabel={t("microphone.delete.action")}
        onConfirm={() => void removeMicChannel(micNode)}
      >
        {t("microphone.delete.body")}
      </ConfirmModal>
    </div>
  );
}
