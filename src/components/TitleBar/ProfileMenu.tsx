import { useMemo, useState } from "react";
import { useMixerStore } from "../../store/mixer";
import { IconButton } from "../IconButton";
import { Ms } from "../Icons";
import { MenuItem } from "../MenuItem";
import { Popover } from "../Popover";
import { useI18n } from "../../i18n";
import { deviceLabels } from "../../lib/deviceLabels";
import { DeviceChoiceLabel } from "../DeviceChoiceLabel";

/**
 * Profile picker. Profiles are live-bound: every mixer change autosaves
 * into the active profile, so rows just switch - there is no Save button.
 */
export function ProfileMenu({
  compact = false,
  onManageProfiles,
}: Readonly<{
  compact?: boolean;
  onManageProfiles: () => void;
}>) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  /** Profile whose auto-switch (trigger) panel is expanded. */
  const [triggerFor, setTriggerFor] = useState<string | null>(null);
  const profiles = useMixerStore((s) => s.profiles);
  const activeProfile = useMixerStore((s) => s.activeProfile);
  const outputDevices = useMixerStore((s) => s.outputDevices);
  const outputLabels = useMemo(() => deviceLabels(outputDevices), [outputDevices]);
  const loadProfile = useMixerStore((s) => s.loadProfile);
  const deleteProfile = useMixerStore((s) => s.deleteProfile);
  const setProfileTrigger = useMixerStore((s) => s.setProfileTrigger);

  const close = () => {
    setOpen(false);
    setTriggerFor(null);
  };

  const triggerLabel = (device: string | null) => {
    if (!device) return null;
    return outputLabels.get(device) ?? device;
  };

  return (
    <div className={compact ? "strip-preset-anchor" : undefined} style={{ position: "relative" }}>
      <button type="button" className={compact ? "strip-preset-button" : "select"} onClick={() => setOpen((o) => !o)} title={t("profiles.title")}>
        <Ms name="bookmarks" />
        <span>{activeProfile ?? t("profiles.title")}</span>
        <Ms name="expand_more" />
      </button>
      <Popover open={open} onClose={close} side="bottom" align={compact ? "center" : "end"} style={{ minWidth: 240 }}>
        {profiles.map((profile) => {
          const isActive = profile.name === activeProfile;
          const trigger = triggerLabel(profile.trigger_device);
          return (
            <div key={profile.name}>
              {/* The actions are siblings of the load button, never children:
                  a button inside a button is invalid, and the old nesting
                  needed stopPropagation on every action to stay usable. */}
              <div className="profile-row">
                <MenuItem
                  className="profile-row-btn"
                  icon={isActive ? "check" : "bookmark"}
                  selected={isActive}
                  onClick={() => {
                    if (!isActive) void loadProfile(profile.name);
                    close();
                  }}
                >
                  <span className="profile-row-main">
                    <span>{profile.name}</span>
                    {trigger && (
                      <span className="profile-row-trigger">
                        <Ms name="bolt" style={{ fontSize: 12 }} />
                        <span className="profile-row-trigger-name">
                          {t("profiles.menu.autoLoads", { device: trigger })}
                        </span>
                      </span>
                    )}
                  </span>
                </MenuItem>
                <div className="profile-row-actions">
                  <IconButton
                    boxed
                    size={15}
                    icon="bolt"
                    title={t("profiles.menu.autoLoadHint")}
                    label={t("profiles.menu.autoSwitchSettings", { profile: profile.name })}
                    onClick={() => setTriggerFor((t) => (t === profile.name ? null : profile.name))}
                  />
                  <IconButton
                    boxed
                    danger
                    size={15}
                    icon="delete"
                    title={t("profiles.delete.action")}
                    label={t("profiles.menu.deleteLabel", { profile: profile.name })}
                    onClick={() => void deleteProfile(profile.name)}
                  />
                </div>
              </div>
              {triggerFor === profile.name && (
                <div className="trigger-panel">
                  <div className="trigger-hint">{t("profiles.menu.triggerHint")}</div>
                  <MenuItem
                    icon="block"
                    selected={profile.trigger_device === null}
                    onClick={() => {
                      void setProfileTrigger(profile.name, null);
                      setTriggerFor(null);
                    }}
                  >
                    {t("profiles.menu.noAutoSwitch")}
                  </MenuItem>
                  {outputDevices.map((d) => (
                    <MenuItem
                      key={d.name}
                      className="device-choice"
                      title={d.description}
                      icon="speaker"
                      selected={d.name === profile.trigger_device}
                      onClick={() => {
                        void setProfileTrigger(profile.name, d.name);
                        setTriggerFor(null);
                      }}
                    >
                      <DeviceChoiceLabel device={d} label={outputLabels.get(d.name)} />
                    </MenuItem>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <div className="menu-sep" />
        <MenuItem
          icon="settings"
          onClick={() => {
            close();
            onManageProfiles();
          }}
        >
          {t("profiles.menu.manage")}
        </MenuItem>
      </Popover>
    </div>
  );
}
