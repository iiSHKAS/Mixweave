# Alternative global shortcuts

The existing X11 and GNOME/Wayland paths remain the default. When enabled
shortcuts cannot be registered, or the session is Wayland without a supported
native integration, the UI offers opt-in evdev access. XWayland registration
success is not treated as proof of compositor-wide delivery. Duplicate user
bindings are a configuration error, not a reason to request privileges.

The first failure exposes the setting and opens a modal. Dismissal and opt-in
are persisted locally on this machine. The setting remains visible after the
alternative succeeds, so the user can stop it. The global shortcuts toggle
also stops it. Repeated registration and cleanup are serialized to avoid
multiple active listeners. The same action dispatch covers global and channel
bindings. Keyboard unplug/replug is checked every three seconds.

## Permission setup

No system changes or privilege prompts occur before the user chooses to enable
the alternative. If a readable keyboard already exists, no password is needed.
Otherwise `pkexec` runs a fixed embedded script using only the real numeric UID.
It requires polkit/pkexec, udevadm and setfacl (the distribution's acl package).
A polkit authentication agent must be available in the desktop session.

The script installs `/etc/udev/rules.d/99-mixweave-keyboard-UID.rules`, granting
that account a read-only ACL on input event nodes tagged `ID_INPUT_KEYBOARD=1`.
It reloads and triggers udev and verifies that a keyboard is readable. Errors
and cancelled authorization do not mark the alternative active. The application
always opens devices read-only and never runs as root. This account permission
is usable by other processes running as that account, as the consent text says.
No raw key events are logged, persisted or sent to the frontend; only configured
action IDs are emitted. Keys are not grabbed exclusively and can also reach the
focused application.

Disabling the alternative closes its device handles; it does not remove the
system rule. To undo the system permission entirely, an administrator can remove
the account-specific rule, reload udev, and remove that account's ACL from the
keyboard event nodes (or reconnect the keyboards). Removing only the rule does
not revoke ACLs already applied to existing nodes. Closing the app is necessary
to revoke access through an already-open descriptor.

## Verification

From the repository root, on a host with the normal Tauri build dependencies:

```sh
npm run build
node scripts/test-shortcut-fallback.cjs
node scripts/api/test-osd-bridge.cjs
cargo test -p mixweave --lib
cargo test -p mixweave --lib commands::input_shortcuts::tests::real_evdev_dispatch_and_shutdown -- --ignored --nocapture
```

The last test needs writable `/dev/uinput` and readable keyboard event nodes.
It creates a temporary virtual keyboard, discovers it through production code,
sends F24 down/repeat/up, verifies a single dispatched action and joins the
stopped listener. It never changes audio or installs permissions. The virtual
device disappears when the test finishes. It runs without a focused app window.

Frontend tests exercise healthy GNOME/X11, unsupported Wayland, registration
failure, deferred consent across reload, cancelled authorization, activation,
audio action dispatch, stale GNOME event suppression, keyboard availability,
global disable, activation failure/retry and alternative disable. IPC is mocked
in these tests; the real device test separately exercises kernel event delivery.

For manual desktop verification, enable shortcuts on a non-GNOME Wayland
session, decline the offer, then reopen it from Settings → Shortcuts. Approve
and authenticate if needed. Focus another application and try both global and
per-channel shortcuts. Disable the alternative and verify they stop. On an
account without existing keyboard access, also verify the actual polkit prompt,
installed rule and persistence after login. That privileged installation path
is not exercised by the automated tests.

## Interactive failure simulation

Close any running Mixweave instance first, then run:

```sh
npm run dev:shortcut-fallback
```

Enable shortcuts in Settings. The debug build reads
`MIXWEAVE_SIMULATE_SHORTCUT_FAILURE=1`, cleans up the existing native bindings,
and deliberately skips native registration. The failure offer is the real UI;
its Details section identifies the simulation. The desktop/session environment
and OSD backend detection are unchanged.

The simulation starts with fresh consent in memory, even if the alternative
was previously enabled. Decline, reopen via Settings, approve and test a shortcut
with another window focused. Alternative event delivery and permission setup
are real: accepting can request administrator authorization if access is missing.
The simulation does not fake successful permission installation.

Consent choices in simulation are not written to localStorage. Close this
instance and run `npm run tauri -- dev` to return to your saved real preference.
Any system permission installed after approval remains installed. Release builds
ignore the simulation environment variable entirely.

## GNOME shortcut latency

GNOME custom bindings now call the existing Tauri single-instance D-Bus endpoint
using `gdbus`, rather than starting the full Mixweave executable on every press.
This avoids PipeWire/GTK startup and AppImage mounting while the app is running.
A quoted shell fallback retains the original executable command for cold starts
or missing gdbus. No input-device permission is required for this path.

On the development host, 12 no-op shortcut commands measured approximately
195 ms median through the old executable path, versus 3 ms through direct D-Bus
(before the small shell-wrapper overhead). These are command round-trip timings,
not a guarantee for total physical-key-to-audio latency on every machine.
Relay tests exercise real shell parsing with spaces, quotes and shell syntax
inside action arguments, including both successful relay and cold-start fallback.
