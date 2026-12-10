use std::ffi::CStr;
use std::io::{self, Write};
use std::path::Path;

use gtk::glib::translate::ToGlibPtr;
use gtk::prelude::{ObjectExt, WidgetExt};

const LOCAL_DESKTOP_ID: &CStr = c"dev.sonux.audio.Local";
const APP_ICON: &[u8] = include_bytes!("../icons/icon.png");

#[link(name = "gdk-3")]
extern "C" {
    fn gdk_wayland_window_announce_csd(window: *mut gtk::gdk::ffi::GdkWindow);
    fn gdk_wayland_window_set_application_id(
        window: *mut gtk::gdk::ffi::GdkWindow,
        application_id: *const libc::c_char,
    );
}

pub fn prepare(window: &tauri::WebviewWindow) -> tauri::Result<()> {
    let gtk_window = window.gtk_window()?;
    if gtk_window.display().type_().name() != "GdkWaylandDisplay" {
        return Ok(());
    }

    // install.sh registers dev.sonux.audio.desktop. The Tauri bundles
    // generate Mixweave.desktop. Match the installed launcher on Wayland.
    let desktop_id = if gtk::gio::DesktopAppInfo::new("dev.sonux.audio.desktop").is_some() {
        Some(c"dev.sonux.audio")
    } else if gtk::gio::DesktopAppInfo::new("Mixweave.desktop").is_some() {
        Some(c"Mixweave")
    } else if is_plasma() {
        match register_local_launcher() {
            Ok(()) => Some(LOCAL_DESKTOP_ID),
            Err(error) => {
                eprintln!("mixweave: could not register the Plasma taskbar icon: {error}");
                None
            }
        }
    } else {
        None
    };

    gtk_window.connect_realize(|window| {
        if let Some(surface) = window.window() {
            // GTK can otherwise request server decorations on KWin when
            // the GTK titlebar is disabled. Our webview draws the controls.
            unsafe {
                gdk_wayland_window_announce_csd(surface.to_glib_none().0);
            }
        }
    });
    if let Some(desktop_id) = desktop_id {
        gtk_window.connect_map(move |window| {
            if let Some(surface) = window.window() {
                // GDK creates the xdg_toplevel when GTK maps the window.
                // Apply the ID again after every hide/show cycle.
                unsafe {
                    gdk_wayland_window_set_application_id(
                        surface.to_glib_none().0,
                        desktop_id.as_ptr(),
                    );
                }
            }
        });
    }
    Ok(())
}

fn is_plasma() -> bool {
    std::env::var("XDG_CURRENT_DESKTOP").is_ok_and(|desktop| {
        desktop
            .split(':')
            .any(|name| name.eq_ignore_ascii_case("KDE"))
    })
}

pub(crate) fn needs_opaque_main_window() -> bool {
    // WebKitGTK's legacy renderer on Wayland can drop tiles on an alpha
    // surface. On accelerated Plasma, let the webview's rounded corners
    // expose the desktop instead of the opaque GTK/WebKit backing.
    !is_plasma()
        || std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_some_and(|value| value != "0")
}

pub(crate) fn configure_renderer() {
    // The legacy fallback incurs costly software copies on Plasma. Use
    // WebKit's accelerated path there, retaining the existing default for
    // GNOME, X11 and NVIDIA proprietary drivers with known protocol errors.
    let accelerated_plasma = is_plasma()
        && crate::commands::linux_shortcuts::is_wayland()
        && !crate::commands::linux_shortcuts::is_gnome()
        && !Path::new("/sys/module/nvidia").exists();
    if !accelerated_plasma && std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }
}

/// A copy launched straight from Cargo or an unintegrated AppImage has no
/// desktop entry for Plasma to resolve. Give it a stable, per-user identity
/// with an absolute icon path so it also works with a warm icon-theme cache.
fn register_local_launcher() -> io::Result<()> {
    let data_dir = dirs::data_dir()
        .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "XDG data directory unavailable"))?;
    let executable = crate::launch_path::launch_path()?;
    let executable = executable.to_str().ok_or_else(|| {
        io::Error::new(io::ErrorKind::InvalidData, "non-UTF-8 launcher executable")
    })?;
    let icon_path = data_dir.join("icons/hicolor/512x512/apps/dev.sonux.audio.Local.png");
    let icon = icon_path
        .to_str()
        .ok_or_else(|| io::Error::new(io::ErrorKind::InvalidData, "non-UTF-8 icon path"))?;
    let entry = gtk::glib::KeyFile::new();
    const SECTION: &str = "Desktop Entry";
    entry.set_string(SECTION, "Type", "Application");
    entry.set_string(SECTION, "Name", "Mixweave");
    entry.set_string(SECTION, "Exec", &desktop_exec(executable));
    entry.set_string(SECTION, "Icon", icon);
    entry.set_boolean(SECTION, "NoDisplay", true);

    write_if_changed(&icon_path, APP_ICON)?;
    let desktop = data_dir.join("applications/dev.sonux.audio.Local.desktop");
    if write_if_changed(&desktop, entry.to_data().as_bytes())? {
        // Refresh Plasma's running service cache on first registration or
        // when the binary has moved. The desktop file also works on login.
        let _ = std::process::Command::new("kbuildsycoca6")
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .status();
    }
    Ok(())
}

fn desktop_exec(executable: &str) -> String {
    let mut quoted = String::from("\"");
    for character in executable.chars() {
        match character {
            '"' | '`' | '$' | '\\' => quoted.push('\\'),
            '%' => quoted.push('%'),
            _ => {}
        }
        quoted.push(character);
    }
    quoted.push('"');
    quoted
}

fn write_if_changed(path: &Path, contents: &[u8]) -> io::Result<bool> {
    match std::fs::read(path) {
        Ok(existing) if existing == contents => return Ok(false),
        Ok(_) => {}
        Err(error) if error.kind() == io::ErrorKind::NotFound => {}
        Err(error) => return Err(error),
    }
    let directory = path
        .parent()
        .expect("launcher artifacts have a parent directory");
    std::fs::create_dir_all(directory)?;
    let mut file = tempfile::NamedTempFile::new_in(directory)?;
    file.write_all(contents)?;
    file.persist(path)?;
    Ok(true)
}
