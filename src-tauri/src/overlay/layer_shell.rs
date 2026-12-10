use std::sync::OnceLock;

use gtk::glib::translate::ToGlibPtr;
use gtk::prelude::*;
use libloading::{Library, Symbol};
use tauri::App;

// GTK can call handlers from this library for the lifetime of a layer window.
static LIBRARY: OnceLock<Option<Library>> = OnceLock::new();

pub(super) fn spawn(app: &App) -> Result<(), Box<dyn std::error::Error>> {
    let Some(library) = LIBRARY
        .get_or_init(|| unsafe { Library::new("libgtk-layer-shell.so.0").ok() })
        .as_ref()
    else {
        return Ok(());
    };

    // These signatures and values come from gtk-layer-shell.h. GTK is
    // initialized and all native window operations here use its main thread.
    type Window = *mut gtk::ffi::GtkWindow;
    const OVERLAY: libc::c_int = 3;
    const EDGES: [libc::c_int; 4] = [0, 1, 2, 3];
    let is_supported: Symbol<unsafe extern "C" fn() -> libc::c_int> =
        unsafe { library.get(b"gtk_layer_is_supported")? };
    if unsafe { is_supported() } == 0 {
        return Ok(());
    }
    let init: Symbol<unsafe extern "C" fn(Window)> =
        unsafe { library.get(b"gtk_layer_init_for_window")? };
    let set_namespace: Symbol<unsafe extern "C" fn(Window, *const libc::c_char)> =
        unsafe { library.get(b"gtk_layer_set_namespace")? };
    let set_layer: Symbol<unsafe extern "C" fn(Window, libc::c_int)> =
        unsafe { library.get(b"gtk_layer_set_layer")? };
    let set_zone: Symbol<unsafe extern "C" fn(Window, libc::c_int)> =
        unsafe { library.get(b"gtk_layer_set_exclusive_zone")? };
    let set_anchor: Symbol<unsafe extern "C" fn(Window, libc::c_int, libc::c_int)> =
        unsafe { library.get(b"gtk_layer_set_anchor")? };

    let window = super::builder(app)
        .focusable(false)
        .visible(false)
        .build()?;
    let gtk_window = window.gtk_window()?;
    let native = gtk_window.upcast_ref::<gtk::Window>().to_glib_none().0;
    unsafe {
        init(native);
        set_namespace(native, c"mixweave-osd".as_ptr());
        set_layer(native, OVERLAY);
        // Cover the full output without reserving any space, including panels.
        set_zone(native, -1);
        for edge in EDGES {
            set_anchor(native, edge, 1);
        }
    }
    // Keep the empty input shape across GTK's decoration and size updates.
    gtk_window.input_shape_combine_region(Some(&gtk::cairo::Region::create()));
    window.show()?;
    Ok(())
}
