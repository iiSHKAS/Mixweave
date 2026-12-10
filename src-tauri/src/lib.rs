mod audio;
mod commands;
mod error;
mod gnome_osd_extension;
mod language_packs;
mod launch_path;
mod mixer;
mod local_api;
mod overlay;
mod persistence;
mod profile_automation;
mod state;
mod update_install;
mod updates;
#[cfg(target_os = "linux")]
mod wayland_window;

// Narrow public surface for the dependency-free offline spatial comparison
// binary. The application modules themselves remain private.
pub use audio::pw_native::{SpatialEngine, SpatialRenderParams, SURROUND_CHANNELS};

use std::collections::HashMap;
use std::sync::mpsc::{self, RecvTimeoutError, Sender};
use std::sync::Arc;
use std::time::Duration;

use tauri::menu::{CheckMenuItem, Menu, MenuItem}; // CheckMenuItem: profile rows
use tauri::tray::TrayIconBuilder;
use tauri::{Emitter, Manager, WindowEvent};

use audio::backend::AudioBackend;
use audio::pactl::PactlBackend;
use audio::pw_native::levels::LevelStore;
use audio::pw_native::PipeWireBackend;
use state::AppState;

struct WindowSizeSaver {
    tx: Sender<persistence::window::WindowSize>,
}

/// GNOME's Wayland custom-keybinding fallback re-invokes our own binary as
/// `mixweave --shortcut <action>`; pull the action back out of raw argv, whether
/// that is this process's own `std::env::args()` or the argv
/// `tauri-plugin-single-instance` forwards from a second launch.
fn shortcut_action_from_args<I, S>(args: I) -> Option<String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let mut args = args.into_iter();
    while let Some(arg) = args.next() {
        if arg.as_ref() == "--shortcut" {
            return args.next().map(|value| value.as_ref().to_string());
        }
    }
    None
}

/// One tiny worker collapses the resize-event burst into a single atomic
/// config write 350 ms after the user stops dragging.
fn window_size_saver() -> WindowSizeSaver {
    let (tx, rx) = mpsc::channel::<persistence::window::WindowSize>();
    std::thread::spawn(move || {
        while let Ok(mut pending) = rx.recv() {
            loop {
                match rx.recv_timeout(Duration::from_millis(350)) {
                    Ok(newer) => pending = newer,
                    Err(RecvTimeoutError::Timeout) => {
                        if let Err(e) = persistence::window::save(pending) {
                            eprintln!("mixweave: saving window size failed: {e}");
                        }
                        break;
                    }
                    Err(RecvTimeoutError::Disconnected) => {
                        let _ = persistence::window::save(pending);
                        return;
                    }
                }
            }
        }
    });
    WindowSizeSaver { tx }
}

pub fn run() {
    #[cfg(target_os = "linux")]
    wayland_window::configure_renderer();

    // A process created by Restart stays dormant until the previous instance
    // has released its PipeWire nodes and single-instance socket.
    commands::settings::wait_for_restart_parent();

    if let Err(error) = persistence::migrate_legacy_config_dir() {
        eprintln!("mixweave: could not migrate legacy settings; refusing to start: {error}");
        return;
    }
    if let Err(error) = persistence::wireplumber::migrate_legacy_conf() {
        eprintln!("mixweave: could not migrate legacy routing rules; refusing to start: {error}");
        return;
    }
    if let Err(error) = persistence::autostart::migrate_legacy_unit() {
        eprintln!("mixweave: could not migrate the legacy autostart unit: {error}");
    }

    // Prefer the native PipeWire backend; fall back to pactl
    // subprocess calls if the native loop can't come up. Levels (real VU
    // metering) are native-only.
    let (backend, levels): (Arc<dyn AudioBackend>, Option<Arc<LevelStore>>) =
        match PipeWireBackend::new() {
            Ok(backend) => {
                let levels = backend.levels.clone();
                (Arc::new(backend), Some(levels))
            }
            Err(e) => {
                eprintln!(
                    "mixweave: native PipeWire backend unavailable ({e}); using pactl fallback"
                );
                (Arc::new(PactlBackend::new()), None)
            }
        };
    let backend_native = levels.is_some();
    let app_state = AppState::new(backend, backend_native);

    let mut context = tauri::generate_context!();
    #[cfg(target_os = "linux")]
    if commands::linux_shortcuts::is_wayland()
        && !commands::linux_shortcuts::is_gnome()
        && wayland_window::needs_opaque_main_window()
    {
        if let Some(main) = context
            .config_mut()
            .app
            .windows
            .iter_mut()
            .find(|window| window.label == "main")
        {
            main.transparent = false;
        }
    }

    let builder = tauri::Builder::default()
        // Must be the first plugin: a second process would otherwise create
        // duplicate virtual devices and split mic/audio links between them.
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            // A GNOME custom-keybinding launch: dispatch to the already
            // running instance instead of stealing focus with the window.
            if let Some(action) = shortcut_action_from_args(&args) {
                let _ = app.emit("mixweave://shortcut", action);
                return;
            }
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_notification::init())
        .manage(updates::UpdateRuntime::default())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .manage(app_state)
        .manage(profile_automation::ProfileAutomationRuntime::default())
        .manage(window_size_saver())
        .invoke_handler(tauri::generate_handler![
            commands::devices::get_virtual_devices,
            commands::devices::get_app_streams,
            commands::devices::get_output_devices,
            commands::hardware::get_hardware_devices,
            commands::hardware::set_hardware_volume,
            commands::hardware::set_hardware_mute,
            commands::devices::init_virtual_devices,
            commands::devices::teardown_virtual_devices,
            commands::devices::get_channel_outputs,
            commands::devices::get_resolved_outputs,
            commands::devices::get_channel_failover,
            commands::devices::set_channel_failover,
            commands::devices::set_channel_output,
            commands::apps::get_seen_apps,
            commands::apps::set_app_ignored,
            commands::apps::set_app_group_ignored,
            commands::apps::forget_app,
            commands::apps::forget_app_group,
            commands::apps::set_app_assignment,
            commands::apps::set_app_group_assignment,
            commands::channels::add_channel,
            commands::channels::rename_channel,
            commands::channels::reorder_channels,
            commands::channels::remove_channel,
            commands::channels::set_channel_icon,
            commands::buses::list_buses,
            commands::buses::add_bus,
            commands::buses::rename_bus,
            commands::buses::remove_bus,
            commands::buses::set_bus_members,
            commands::buses::set_bus_exclude,
            commands::buses::set_bus_volume,
            commands::buses::set_bus_mute,
            commands::buses::set_streamer_mode_enabled,
            commands::routing::route_app_to_channel,
            commands::routing::route_app_group_to_channel,
            commands::routing::set_channel_volume,
            commands::routing::toggle_channel_mute,
            commands::routing::set_channel_stream_volume,
            commands::routing::toggle_channel_stream_mute,
            commands::routing::set_app_volume,
            commands::routing::rename_app,
            commands::routing::set_monitor,
            commands::mic::get_mic_config,
            commands::mic::get_mic_configs,
            commands::mic::set_mic_config,
            commands::mic::add_mic_channel,
            commands::mic::remove_mic_channel,
            commands::mic::reorder_mic_channels,
            commands::mic::get_input_devices,
            commands::mic::get_mic_clients,
            commands::mic::get_mic_test_status,
            commands::mic::start_mic_test_recording,
            commands::mic::stop_mic_test_recording,
            commands::mic::play_mic_test_loop,
            commands::mic::stop_mic_test_playback,
            commands::mic::list_mic_presets,
            commands::mic::save_mic_preset,
            commands::mic::delete_mic_preset,
            commands::channel_test::get_channel_test_status,
            commands::channel_test::start_channel_test_recording,
            commands::channel_test::stop_channel_test_recording,
            commands::channel_test::play_channel_test_loop,
            commands::channel_test::stop_channel_test_playback,
            commands::channel_test::play_channel_test_sample,
            commands::eq::get_channel_eq_configs,
            commands::eq::set_channel_eq,
            commands::eq::test_spatial_channel,
            commands::eq::list_eq_presets,
            commands::eq::save_user_eq_preset,
            commands::eq::delete_user_eq_preset,
            commands::eq::export_channel_eq,
            commands::eq::export_channel_eq_to_file,
            commands::eq::import_eq_config,
            commands::eq::import_eq_file,
            commands::profiles::list_profiles,
            commands::profiles::get_profile_snapshot,
            commands::profiles::get_profile_content,
            commands::profiles::load_profile,
            commands::profiles::delete_profile,
            commands::profiles::set_profile_trigger,
            commands::profiles::create_blank_profile,
            commands::profiles::copy_profile,
            commands::profiles::rename_profile,
            commands::profiles::get_active_profile,
            profile_automation::get_profile_automation,
            profile_automation::save_profile_automation,
            profile_automation::get_profile_automation_status,
            profile_automation::list_running_applications,
            commands::settings::get_backend_info,
            commands::settings::get_language_pack_catalog,
            commands::settings::open_language_pack_location,
            commands::settings::get_autostart,
            commands::settings::get_backup_status,
            commands::settings::create_backup,
            commands::settings::open_backup_location,
            commands::settings::choose_backup_for_restore,
            commands::settings::cancel_backup_restore,
            commands::settings::restore_backup,
            commands::settings::set_autostart,
            commands::settings::get_default_devices,
            commands::settings::set_default_output,
            commands::settings::set_default_input,
            commands::settings::get_prefs,
            commands::settings::sync_volume_ranges,
            commands::settings::set_device_label_style,
            commands::settings::set_meter_mode,
            commands::settings::set_onboarded,
            commands::settings::set_balance_channels,
            commands::settings::set_balance_visible,
            commands::settings::set_overlay_enabled,
            commands::settings::set_local_api_enabled,
            commands::settings::set_start_minimized,
            commands::settings::set_multiple_mics,
            commands::settings::reset_app,
            commands::settings::restart_app,
            updates::get_update_status,
            updates::set_auto_update,
            updates::check_and_install_update,
            commands::linux_shortcuts::detect_shortcut_backend,
            commands::linux_shortcuts::shortcut_failure_simulated,
            commands::input_shortcuts::sync_input_shortcuts,
            commands::input_shortcuts::enable_input_shortcut_access,
            commands::linux_shortcuts::sync_gnome_shortcuts,
            commands::linux_shortcuts::show_gnome_osd,
        ])
        .setup(move |app| {
            build_tray(app)?;
            local_api::start(app.handle().clone());
            updates::start(app.handle().clone());
            app.state::<profile_automation::ProfileAutomationRuntime>()
                .start(app.handle().clone());
            spawn_background_app_router(app.handle().clone());
            // The window starts hidden (config) to avoid a flash; show it
            // now unless launched with --minimized (autostart-to-tray) or
            // --shortcut (a GNOME custom keybinding launched us cold, before
            // any instance was running to catch it via single-instance).
            let cold_start_shortcut = shortcut_action_from_args(std::env::args());
            let minimized =
                cold_start_shortcut.is_some() || std::env::args().any(|a| a == "--minimized");
            if let Some(window) = app.get_webview_window("main") {
                #[cfg(target_os = "linux")]
                if !commands::linux_shortcuts::is_gnome() {
                    if let Err(error) = wayland_window::prepare(&window) {
                        eprintln!("mixweave: could not configure the Wayland window: {error}");
                    }
                }
                if let Some(size) = persistence::window::load() {
                    let _ = window.set_size(tauri::LogicalSize::new(
                        f64::from(size.width),
                        f64::from(size.height),
                    ));
                }
                // Set explicitly rather than relying on the bundler's implicit
                // default-window-icon: on Linux the taskbar/dash icon is the
                // one place that path has proven unreliable across GTK/Wayland
                // versions, while this exact decode (tauri::image::Image::from_bytes,
                // the "image-png" feature) is already known-good for the tray icon below.
                if let Ok(icon) =
                    tauri::image::Image::from_bytes(include_bytes!("../icons/icon.png"))
                {
                    let _ = window.set_icon(icon);
                }
                if !minimized {
                    let _ = window.show();
                }
            }
            if let Some(action) = cold_start_shortcut {
                let _ = app.emit("mixweave://shortcut", action);
            }
            if let Some(levels) = levels {
                spawn_level_emitter(app.handle().clone(), levels);
            }
            overlay::spawn(app);
            gnome_osd_extension::ensure_installed();
            Ok(())
        })
        // Close button hides to tray instead of quitting.
        .on_window_event(|window, event| match event {
            WindowEvent::Resized(size)
                if window.label() == "main"
                    && !window.is_maximized().unwrap_or(false)
                    && !window.is_fullscreen().unwrap_or(false) =>
            {
                let scale = window.scale_factor().unwrap_or(1.0).max(0.1);
                let logical = persistence::window::WindowSize {
                    width: (f64::from(size.width) / scale).round() as u32,
                    height: (f64::from(size.height) / scale).round() as u32,
                };
                eprintln!(
                    "mixweave: window resized to {}x{}",
                    logical.width, logical.height
                );
                if logical.width >= persistence::window::MIN_WIDTH
                    && logical.height >= persistence::window::MIN_HEIGHT
                {
                    let saver = window.app_handle().state::<WindowSizeSaver>();
                    let _ = saver.tx.send(logical);
                }
            }
            WindowEvent::CloseRequested { api, .. } => {
                api.prevent_close();
                if let Err(e) = window.hide() {
                    eprintln!("mixweave: failed to hide window: {e}");
                }
            }
            _ => {}
        });

    #[cfg(target_os = "linux")]
    if tauri::is_dev() {
        match builder.build(context) {
            Ok(app) => {
                let exit_code = app.run_return(|_, _| {});
                commands::settings::finish_dev_run(exit_code);
            }
            Err(error) => {
                eprintln!("mixweave: fatal error while starting development mode: {error}");
                std::process::exit(1);
            }
        }
    }
    let result = builder.run(context);

    if let Err(e) = result {
        eprintln!("mixweave: fatal error while running tauri application: {e}");
        std::process::exit(1);
    }
}

/// Preserve application auto-routing while the window is minimized or hidden
/// in the tray. The visible webview already requests the same snapshot for its
/// app list, so this worker stays idle while the window is onscreen.
fn spawn_background_app_router(handle: tauri::AppHandle) {
    std::thread::spawn(move || {
        let mut last_error = None;
        loop {
            std::thread::sleep(Duration::from_millis(500));
            let poll_in_background = handle
                .get_webview_window("main")
                .map(|w| {
                    should_poll_app_routes_in_background(
                        w.is_visible().unwrap_or(true),
                        w.is_minimized().unwrap_or(false),
                    )
                })
                .unwrap_or(false);
            if !poll_in_background {
                last_error = None;
                continue;
            }

            let result = commands::devices::poll_app_streams(handle.state::<AppState>().inner());
            match result {
                Ok(_) => last_error = None,
                Err(error) if last_error.as_deref() != Some(error.as_str()) => {
                    eprintln!("mixweave: background application routing failed: {error}");
                    last_error = Some(error);
                }
                Err(_) => {}
            }
        }
    });
}

fn should_poll_app_routes_in_background(visible: bool, minimized: bool) -> bool {
    !visible || minimized
}

/// Streams per-channel peak levels to the UI at 10 Hz as `levels` events.
/// Peaks are drained (read-and-reset), so silence decays to zero.
fn spawn_level_emitter(handle: tauri::AppHandle, levels: Arc<LevelStore>) {
    std::thread::spawn(move || {
        let mut prev_all_zero = false;
        loop {
            std::thread::sleep(Duration::from_millis(100));
            // The app's dominant state is sitting in the tray during a game.
            // Don't lock the registry, serialize a map and wake the webview
            // for a window nobody can see.
            let onscreen = handle
                .get_webview_window("main")
                .map(|w| w.is_visible().unwrap_or(true) && !w.is_minimized().unwrap_or(false))
                .unwrap_or(true);
            let meters_enabled = handle
                .state::<AppState>()
                .lock_mixer()
                .map(|mixer| mixer.prefs.meter_mode != persistence::prefs::MeterMode::Off)
                .unwrap_or(true);
            if !onscreen || !meters_enabled {
                // Discard without serializing/emitting so a peak accumulated
                // while suppressed cannot flash when visuals resume.
                levels.discard_all();
                prev_all_zero = false;
                continue;
            }
            // The meter registry is dynamic (user-defined channels + mic).
            let payload: HashMap<String, [f32; 2]> = levels
                .names()
                .into_iter()
                .map(|(name, slot)| (name, [levels.drain(slot, 0), levels.drain(slot, 1)]))
                .collect();
            // Emit the first all-zero frame so the meters settle to zero, then
            // go quiet until sound returns instead of pushing silence at 10 Hz.
            let all_zero = payload.values().all(|[l, r]| *l < 1e-4 && *r < 1e-4);
            if all_zero && prev_all_zero {
                continue;
            }
            prev_all_zero = all_zero;
            if handle.emit_to("main", "levels", &payload).is_err() {
                // App is shutting down.
                break;
            }
        }
    });
}

/// Build the tray menu, including the live Profiles submenu (check on the
/// active profile). Rebuilt via `refresh_tray` whenever profiles change.
fn build_tray_menu(app: &tauri::AppHandle) -> Result<Menu<tauri::Wry>, Box<dyn std::error::Error>> {
    use tauri::menu::{IsMenuItem, Submenu};

    let show = MenuItem::with_id(app, "show", "Show Window", true, None::<&str>)?;
    let restart = MenuItem::with_id(app, "restart", "Restart Application", true, None::<&str>)?;

    let active = app
        .state::<AppState>()
        .lock_mixer()
        .ok()
        .and_then(|m| m.active_profile.clone());
    let profile_items: Vec<CheckMenuItem<tauri::Wry>> = persistence::profiles::list()
        .unwrap_or_default()
        .into_iter()
        .map(|info| {
            CheckMenuItem::with_id(
                app,
                format!("profile:{}", info.name),
                &info.name,
                true,
                active.as_deref() == Some(info.name.as_str()),
                None::<&str>,
            )
        })
        .collect::<Result<_, _>>()?;
    let profile_refs: Vec<&dyn IsMenuItem<tauri::Wry>> = profile_items
        .iter()
        .map(|i| i as &dyn IsMenuItem<tauri::Wry>)
        .collect();
    let profiles_menu = Submenu::with_items(app, "Profiles", true, &profile_refs)?;

    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    Ok(Menu::with_items(
        app,
        &[&show, &profiles_menu, &restart, &quit],
    )?)
}

/// Rebuild the tray menu (called after anything that changes profiles or
/// their active state).
pub(crate) fn refresh_tray(app: &tauri::AppHandle) {
    let handle = app.clone();
    // Profile commands can hold the profile operation lock on an API worker.
    // Schedule GTK work so that worker can release the lock without waiting
    // for the UI thread, which might itself be polling the mixer.
    if let Err(e) = app.run_on_main_thread(move || {
        if let Some(tray) = handle.tray_by_id("sink-tray") {
            match build_tray_menu(&handle) {
                Ok(menu) => {
                    if let Err(e) = tray.set_menu(Some(menu)) {
                        eprintln!("mixweave: tray menu refresh failed: {e}");
                    }
                }
                Err(e) => eprintln!("mixweave: tray menu rebuild failed: {e}"),
            }
        }
    }) {
        eprintln!("mixweave: tray menu refresh could not be scheduled: {e}");
    }
}

fn build_tray(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let menu = build_tray_menu(app.handle())?;

    // Dedicated 22px tray glyph from the icon pack (white for the common
    // dark panel; the full-color icon stays on the window/dock).
    let icon = tauri::image::Image::from_bytes(include_bytes!("../icons/tray.png"))?;

    TrayIconBuilder::with_id("sink-tray")
        .icon(icon)
        .tooltip("Mixweave")
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_menu_event(move |app, event| {
            let id = event.id.as_ref();
            if let Some(name) = id.strip_prefix("profile:") {
                // Switch profiles straight from the tray; tell the UI.
                match commands::profiles::load_profile(app.clone(), app.state(), name.to_string()) {
                    Ok(()) => {
                        let _ = app.emit("profile-changed", name);
                    }
                    Err(e) => eprintln!("mixweave: tray profile switch failed: {e}"),
                }
                return;
            }
            match id {
                "show" => {
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
                "restart" => {
                    if let Err(error) = commands::settings::restart_app(app.clone()) {
                        eprintln!("mixweave: restart failed: {error}");
                    }
                }
                "quit" => {
                    // Clean up our virtual sinks before exiting. Best-effort:
                    // log failures but never block quitting.
                    let state = app.state::<AppState>();
                    for err in state.teardown_virtual_sinks() {
                        eprintln!("mixweave: teardown: {err}");
                    }
                    app.exit(0);
                }
                _ => {}
            }
        })
        .build(app)?;

    Ok(())
}
