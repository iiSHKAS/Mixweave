import { Modal } from "./Modal";
import { Ms } from "./Icons";
import { useI18n } from "../i18n";
import { useShortcutFallback } from "../store/shortcutFallback";

export function ShortcutFallbackModal() {
  const { t } = useI18n();
  const state = useShortcutFallback();
  return <Modal open={state.open} onClose={state.dismiss} title={t("shortcuts.fallback.title")}
    className="shortcut-fallback-modal" dismissible={!state.busy}>
    <div className="shortcut-fallback-intro">
      <span className="shortcut-fallback-icon"><Ms name="keyboard" style={{ fontSize: 28 }} /></span>
      <p className="modal-text">{t("shortcuts.fallback.description")}</p>
    </div>
    <div className="shortcut-fallback-permission">
      <Ms name="admin_panel_settings" style={{ fontSize: 22 }} />
      <div><strong>{t("shortcuts.fallback.permissionTitle")}</strong>
        <p>{t("shortcuts.fallback.permission")}</p></div>
    </div>
    <p className="modal-text">{t("shortcuts.fallback.password")}</p>
    <p className="modal-text">{t("shortcuts.fallback.later")}</p>
    <details className="shortcut-fallback-details">
      <summary>{t("shortcuts.fallback.details")}</summary>
      <p>{t("shortcuts.fallback.permissionDetails")}</p>
      {state.reason && <p dir="auto">{state.reason}</p>}
    </details>
    {state.error && <p className="shortcut-fallback-error" role="alert" dir="auto">{state.error}</p>}
    <div className="modal-btns">
      <button className="modal-btn" disabled={state.busy} onClick={state.dismiss}>{t("shortcuts.fallback.laterButton")}</button>
      <button className="modal-btn primary" disabled={state.busy} onClick={() => void state.enable()}>
        {t(state.busy ? "shortcuts.fallback.authorizing" : "shortcuts.fallback.enable")}
      </button>
    </div>
  </Modal>;
}
