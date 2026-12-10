//! Dedicated click-through OSD using X11 window hints or Wayland layer shell.
//! GNOME on Wayland draws its OSD through the existing Shell extension.

use tauri::{App, WebviewUrl, WebviewWindowBuilder};

#[cfg(target_os = "linux")]
mod layer_shell;

const OSD_WINDOW_LABEL: &str = "osd";

// Transparent, click-through canvas the OSD card slides around inside of.
// Spans the whole monitor (rather than just a strip near one edge) so the
// card's CSS position - any of the six corners/edges the user can pick in
// Settings > Popup Overlay - always lands inside the window instead of
// being clipped by it; see the `.pos-*` rules in globals.css.
const FALLBACK_WIDTH: f64 = 1920.0;
const FALLBACK_HEIGHT: f64 = 1080.0;

pub fn spawn(app: &App) {
    if crate::commands::linux_shortcuts::is_wayland() {
        #[cfg(target_os = "linux")]
        if !crate::commands::linux_shortcuts::is_gnome() {
            if let Err(error) = layer_shell::spawn(app) {
                eprintln!("mixweave: could not create the Wayland OSD: {error}");
            }
        }
        return;
    }

    let mut x = 0.0;
    let mut y = 0.0;
    let mut width = FALLBACK_WIDTH;
    let mut height = FALLBACK_HEIGHT;
    if let Ok(Some(monitor)) = app.primary_monitor() {
        let scale = monitor.scale_factor();
        x = f64::from(monitor.position().x) / scale;
        y = f64::from(monitor.position().y) / scale;
        width = f64::from(monitor.size().width) / scale;
        height = f64::from(monitor.size().height) / scale;
    }

    let result = builder(app)
        .inner_size(width, height)
        .position(x, y)
        .always_on_top(true)
        .visible_on_all_workspaces(true)
        .visible(true)
        .build();

    match result {
        Ok(window) => {
            if let Err(error) = window.set_ignore_cursor_events(true) {
                eprintln!("mixweave: could not make the OSD window click-through: {error}");
            }
        }
        Err(error) => eprintln!("mixweave: could not create the OSD overlay window: {error}"),
    }
}

fn builder(app: &App) -> WebviewWindowBuilder<'_, tauri::Wry, App> {
    WebviewWindowBuilder::new(
        app,
        OSD_WINDOW_LABEL,
        WebviewUrl::App("index.html?osd=1".into()),
    )
    .title("Mixweave OSD")
    .decorations(false)
    .transparent(true)
    .skip_taskbar(true)
    .resizable(false)
    .shadow(false)
    .focused(false)
}
