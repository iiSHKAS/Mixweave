export const ENGLISH_TRANSLATIONS = {
  "shortcuts.fallback.permissionDetails": "Keyboard access is granted to your account, so other processes under that account can also use it. Mixweave does not store or send your typing. Disabling the alternative stops listening but leaves the system permission installed.",
  "shortcuts.fallback.simulated": "Development simulation: the normal shortcut backend was deliberately skipped. Your desktop environment is unchanged. Alternative shortcuts use real keyboard input; consent choices in this session are not saved.",
  "shortcuts.fallback.disconnected": "Keyboard disconnected or access lost. Waiting for an accessible keyboard…",
  "shortcuts.fallback.unsupported": "This Wayland desktop has no supported native global-shortcut backend. XWayland registration alone only provides shortcuts while the application is focused.",
  "shortcuts.fallback.title": "Enable alternative shortcuts?",
  "shortcuts.fallback.description": "Global shortcuts could not be activated. Current support covers X11 generally; on Wayland, only GNOME is supported.",
  "shortcuts.fallback.permissionTitle": "Read access to keyboard devices",
  "shortcuts.fallback.permission": "The alternative reads keyboard input even when another app is focused.",
  "shortcuts.fallback.password": "If needed, the system will ask for an administrator password. Setup is usually required only once.",
  "shortcuts.fallback.later": "You can enable this later in Settings.",
  "shortcuts.fallback.details": "Details",
  "shortcuts.fallback.laterButton": "Not now",
  "shortcuts.fallback.enable": "Enable alternative",
  "shortcuts.fallback.authorizing": "Waiting for authorization…",
  "shortcuts.fallback.setting": "Alternative keyboard access",
  "shortcuts.fallback.settingDescription": "The regular method failed. Enable direct keyboard access with your permission.",
  "shortcuts.fallback.active": "Active · listening for global shortcuts",
  "shortcuts.fallback.waiting": "Enabled · waiting for shortcuts or keyboard access",

  "updates.title": "Updates",
  "updates.automatic": "Automatic updates",
  "updates.description": "Enabled by default for AppImage. Contacts GitHub every six hours while running, then downloads and installs signed updates. Never restarts automatically. Disabling cancels a pending download; a replacement already in progress finishes.",
  "updates.unsupported": "Self-updates are available only for a user-owned AppImage.",
  "updates.unconfigured": "This build has no update signing key configured.",
  "updates.idle": "No update check yet.",
  "updates.checking": "Checking for updates…",
  "updates.current": "You are up to date.",
  "updates.downloading": "Downloading {{version}} automatically…",
  "updates.installing": "Installing {{version}}…",
  "updates.installed": "Version {{version}} is installed and will run next time you open Mixweave.",
  "updates.error": "Update failed",
  "updates.error.network": "Could not reach GitHub. Check your internet connection and try again.",
  "updates.error.timeout": "The update server took too long to respond. Try again later.",
  "updates.error.tls": "The secure connection to GitHub failed. Check your system date and time and certificates.",
  "updates.error.signature": "The downloaded update failed signature verification and was rejected.",
  "updates.error.other": "The update could not be completed.",
  "updates.error.details": "Technical details",
  "updates.restart": "Restart now (brief audio interruption)",
  "updates.check": "Check and install update",
  "app.name": "Mixweave",
  "navigation.mixer": "Mixer",
  "navigation.applications": "Applications",
  "navigation.apps": "Apps",
  "navigation.profiles": "Profiles",
  "navigation.microphone": "Mic",
  "navigation.settings": "Settings",
  "navigation.audioWorkspace": "Audio workspace",
  "navigation.customChannels": "Custom channels",
  "common.action.add": "Add",
  "common.action.back": "Back",
  "common.action.cancel": "Cancel",
  "common.action.close": "Close",
  "common.action.create": "Create",
  "common.action.delete": "Delete",
  "common.action.dismiss": "Dismiss",
  "common.action.done": "Done",
  "common.action.export": "Export",
  "common.action.import": "Import",
  "common.action.next": "Next",
  "common.action.reload": "Reload",
  "common.action.rename": "Rename",
  "common.action.replay": "Replay",
  "common.action.reset": "Reset",
  "common.action.restart": "Restart",
  "common.action.save": "Save",
  "common.action.skip": "Skip",
  "common.state.active": "Active",
  "common.state.fallback": "fallback",
  "common.state.loading": "Loading…",
  "common.state.native": "native",
  "common.state.off": "off",
  "common.systemDefault": "System default",
  "common.information": "{{label}} information",
  "common.help": "{{label}} help",
  "common.defaultResetHint": "Default: {{value}} (double-click to reset)",
  "window.minimize": "Minimize",
  "window.maximize": "Maximize",
  "window.closeToTray": "Close (hide to tray)",
  "window.closeToTrayHint": "Hides to tray - quit from the tray menu",
  "errors.audio": "Audio error:",
  "errors.restartHint": "Restart the application without deleting settings",
  "errors.restartFailed": "Could not restart Mixweave: {{cause}}",
  "errors.shortcutsDuplicate": "Each global shortcut must use a different key combination.",
  "errors.shortcutsRegistration": "Could not register {{shortcuts}} globally. Other shortcuts remain active.",
  "settings.title": "Settings",
  "settings.subtitle": "Tune Mixweave to fit your setup.",
  "settings.appearance.section": "Appearance",
  "settings.theme.title": "Theme",
  "settings.theme.description": "Light Mode, Dark Mode with the red mute treatment, or follow the system",
  "settings.theme.original": "Light Mode",
  "settings.theme.dark": "Dark Mode",
  "settings.theme.system": "Follow System",
  "settings.overlay.section": "Popup Overlay",
  "settings.osd.title": "Shortcut popup",
  "settings.osd.description": "How the volume popup looks when you use a shortcut. Choosing one shows a preview.",
  "settings.osd.segments": "Segments",
  "settings.osd.fader": "Vertical fader",
  "settings.osd.waves": "Waves",
  "settings.osd.sample": "Game",
  "settings.osd.position.title": "Position",
  "settings.osd.position.description": "Where the popup appears on screen. Choosing one shows a preview.",
  "settings.osd.position.topRight": "Top right",
  "settings.osd.position.middleRight": "Middle right",
  "settings.osd.position.bottomRight": "Bottom right",
  "settings.osd.position.topLeft": "Top left",
  "settings.osd.position.middleLeft": "Middle left",
  "settings.osd.position.bottomLeft": "Bottom left",
  "settings.language.title": "Language",
  "settings.language.description": "Use your system language or choose an installed translation",
  "settings.language.system": "System default",
  "settings.language.systemResolved": "System default ({{language}})",
  "settings.language.location": "Translation files: {{location}}",
  "settings.language.openFolder": "Open translations folder",
  "settings.language.reload": "Reload languages",
  "settings.language.reloading": "Reloading…",
  "settings.language.warningOne": "{{count}} language-pack warning",
  "settings.language.warningMany": "{{count}} language-pack warnings",
  "settings.language.unavailableOption": "{{locale}} (unavailable)",
  "settings.language.help": "Copy custom-example.json, choose a locale, and translate any values. Missing entries fall back to English.",
  "settings.language.warningDetails": "Translation warnings",
  "settings.meters.title": "Live meter refresh rate",
  "settings.meters.description": "Mixer tab only, while it is open. {{detail}}.",
  "settings.meters.cpuHint": "Higher refresh rates use more CPU.",
  "settings.meters.monitor.label": "Monitor refresh rate",
  "settings.meters.monitor.detail": "Match the display for the smoothest motion",
  "settings.meters.fps144.label": "144 FPS",
  "settings.meters.fps144.detail": "Cap live meter animation at 144 FPS",
  "settings.meters.fps120.label": "120 FPS",
  "settings.meters.fps120.detail": "Cap live meter animation at 120 FPS",
  "settings.meters.fps100.label": "100 FPS",
  "settings.meters.fps100.detail": "Cap live meter animation at 100 FPS",
  "settings.meters.fps60.label": "60 FPS",
  "settings.meters.fps60.detail": "Cap live meter animation at 60 FPS",
  "settings.meters.off.label": "Off",
  "settings.meters.off.detail": "Disable live meter visuals",
  "settings.preferences.section": "Preferences",
  "settings.startup.section": "Startup",
  "settings.naming.title": "Device naming",
  "settings.naming.description": "Naming scheme for Mixweave-managed devices",
  "settings.naming.plain": "Plain",
  "settings.naming.suffix": "Suffix",
  "settings.naming.prefix": "Prefix",
  "settings.naming.plainExample": "Game",
  "settings.naming.suffixExample": "Game (Mixweave)",
  "settings.naming.prefixExample": "Mixweave · Game",
  "settings.defaults.output.title": "Default output",
  "settings.defaults.output.description": "Where channels set to “System default” play",
  "settings.defaults.input.title": "Default input",
  "settings.defaults.input.description": "System microphone used when a profile follows the default input",
  "settings.microphones.multiple.title": "Multiple microphone channels",
  "settings.microphones.multiple.description": "Advanced · publish separate processed microphones for applications",
  "settings.microphones.multiple.tip": "One virtual microphone is recommended for most setups. Add another only when an application or production workflow needs an independently processed input.",
  "settings.balance.title": "Balance slider",
  "settings.balance.description": "ChatMix-style blend of two channels in the workspace bar",
  "settings.overlay.enable.title": "Show popup overlay",
  "settings.overlay.enable.description": "Show the volume popup when levels change from shortcuts or the local API",
  "settings.localApi.title": "Local API",
  "settings.localApi.description": "Allow other apps on this computer to control Mixweave over local HTTP",
  "settings.autostart.title": "Start at login",
  "settings.autostart.description": "systemd user service, starts with your desktop session",
  "settings.autostart.minimized.title": "Start minimized",
  "settings.autostart.minimized.description": "Boot to the tray instead of opening the window",
  "settings.automation.section": "Automatic profile activation",
  "settings.automation.enable.title": "Enable automatic activation",
  "settings.automation.enable.description": "Activate profiles when their linked games or applications start",
  "settings.automation.info.label": "How profile switching works",
  "settings.automation.info.text": "When a linked application starts, Mixweave activates its profile. If several linked applications run, the newest one takes priority. Selecting a profile manually overrides automation until the matched application closes.",
  "settings.automation.return.title": "After linked applications close",
  "settings.automation.return.description": "Choose which profile Mixweave should use next",
  "settings.automation.return.previous": "Restore the previous profile",
  "settings.automation.return.named": "Return to {{profile}}",
  "settings.automation.notifications.title": "Profile switch notifications",
  "settings.automation.notifications.description": "Show a desktop notification when Mixweave changes profiles automatically",
  "settings.shortcuts.section": "Global shortcuts",
  "settings.shortcuts.enable.title": "Enable shortcuts",
  "settings.shortcuts.enable.description": "Control audio while games and other apps are focused",
  "settings.shortcuts.info.label": "Recording shortcuts",
  "settings.shortcuts.info.text": "Click a binding, then press the keyboard shortcut you want. The change is saved immediately.\n\nPress Backspace or Delete to clear one binding, or Escape to cancel.",
  "settings.shortcuts.game": "Mute Game",
  "settings.shortcuts.chat": "Mute Chat",
  "settings.shortcuts.microphone": "Mute microphone",
  "settings.shortcuts.restart": "Restart application",
  "settings.shortcuts.recording": "Press a key to bind",
  "settings.shortcuts.placeholder": "Click and press keys",
  "settings.shortcuts.inputHint": "Click, then press a keyboard shortcut. Backspace or Delete clears it; Escape cancels.",
  "settings.shortcuts.recordingLabel": "{{label}}: press a key to bind",
  "settings.shortcuts.label": "{{label}} shortcut",
  "settings.shortcuts.restoreDefaults": "Restore defaults",
  "settings.backups.section": "Backups",
  "settings.backups.manual.title": "Manual backups",
  "settings.backups.checking": "Checking backups…",
  "settings.backups.none": "No backups yet",
  "settings.backups.countOne": "{{count}} backup",
  "settings.backups.countMany": "{{count}} backups",
  "settings.backups.last": "{{count}} · Last backup: {{date}} at {{time}}",
  "settings.backups.create": "Create backup",
  "settings.backups.creating": "Creating…",
  "settings.backups.location.title": "Backup location",
  "settings.backups.location.description": "Backups remain there until you delete them",
  "settings.backups.location.open": "Open backup location",
  "settings.backups.restore.title": "Restore backup",
  "settings.backups.restore.description": "Creates an automatic recovery backup first",
  "settings.backups.restore.action": "Restore backup…",
  "settings.about.section": "About",
  "settings.about.engine.title": "Audio engine",
  "settings.about.engine.native": "Native PipeWire (pipewire-rs) - live metering, passive routing",
  "settings.about.engine.fallback": "pactl fallback - native engine unavailable on this system",
  "settings.about.appDescription": "Customized from Sink · GPL-3.0 · config in ~/.config/mixweave",
  "settings.about.tutorial.title": "Tutorial",
  "settings.about.tutorial.description": "Replay the first-run tour",
  "settings.about.restart.title": "Restart application",
  "settings.about.restart.description": "Reload the audio engine and interface without deleting settings",
  "settings.about.reset.title": "Reset Mixweave",
  "settings.about.reset.description": "Erase all channels, mixes, profiles, app history and preferences",
  "settings.about.reset.action": "Reset…",
  "settings.multipleDialog.title": "Enable multiple microphones?",
  "settings.multipleDialog.body": "Most users should publish only one virtual microphone. Multiple channels capture and process audio independently and can make device lists and application setup more complex.",
  "settings.multipleDialog.detail": "Enable this only when you need separate processed inputs, alternate processing, or production stems.",
  "settings.multipleDialog.confirm": "Enable advanced feature",
  "settings.restoreDialog.title": "Restore {{name}}?",
  "settings.restoreDialog.backup": "backup",
  "settings.restoreDialog.confirm": "Restore and restart",
  "settings.restoreDialog.body": "Your current Mixweave setup will be replaced. Before restoring, Mixweave will save it as a clearly labelled Automatic Recovery Backup, then restart.",
  "settings.resetDialog.title": "Reset Mixweave?",
  "settings.resetDialog.confirm": "Reset everything",
  "settings.resetDialog.body": "Everything you've set up - channels, mixes, profiles, app assignments, history and preferences - is permanently deleted, and Mixweave relaunches as if freshly installed.",
  "applications.title": "Applications",
  "applications.description": "Route each app's audio to a channel",
  "applications.streamOne": "{{count}} stream",
  "applications.streamMany": "{{count}} streams",
  "applications.empty.title": "No apps are playing audio.",
  "applications.empty.body": "Start something noisy and it will show up here.",
  "applications.unrouted": "Unrouted",
  "applications.missing": "Missing",
  "applications.notRunning": "Not running · {{count}}",
  "applications.ignoredOne": "{{count}} ignored app",
  "applications.ignoredMany": "{{count}} ignored apps",
  "applications.playing": "Playing audio",
  "applications.silent": "Silent",
  "applications.discoveredAs": "Discovered as “{{name}}”",
  "applications.rename": "Rename {{name}}",
  "applications.ignore": "Ignore {{name}}",
  "applications.ignoreHint": "Ignore - hide this app from Mixweave",
  "applications.streamNumber": "stream #{{number}}",
  "applications.volume": "{{name}} volume",
  "applications.lastSeen": "last seen {{time}}",
  "applications.stopIgnoring": "Stop ignoring {{name}}",
  "applications.stopIgnoringHint": "Stop ignoring",
  "applications.forget": "Forget {{name}}",
  "applications.forgetHint": "Forget - erase from history (and its routing/alias)",
  "applications.missingHint": "Assigned to “{{channel}}”, which no profile in use has. Audio plays on the default output until that channel exists again.",
  "channel.mute": "Mute",
  "channel.muted": "Muted",
  "channel.listen": "Listen",
  "channel.listening": "Listening",
  "channel.listenHint": "Listen to this channel on the default output",
  "channel.section": "Channel",
  "channel.subtitle": "Level, output and processing for this channel.",
  "channel.apps": "Applications",
  "channel.presets": "Presets",
  "channel.volume": "Volume",
  "channel.volumeLabel": "{{channel}} volume",
  "channel.device": "Device",
  "channel.appsOne": "{{count}} app",
  "channel.appsMany": "{{count}} apps",
  "channel.appsHint": "Choose applications assigned to this channel",
  "channel.shortcuts.button": "Keyboard shortcuts for {{channel}}",
  "channel.shortcuts.title": "{{channel}} shortcuts",
  "channel.shortcuts.buttonPersonal": "Personal shortcuts for {{channel}}",
  "channel.shortcuts.buttonStream": "Stream shortcuts for {{channel}}",
  "channel.shortcuts.titlePersonal": "{{channel}} • Personal shortcuts",
  "channel.shortcuts.titleStream": "{{channel}} • Stream shortcuts",
  "channel.shortcuts.mute": "Mute / unmute",
  "channel.shortcuts.volumeUp": "Volume up",
  "channel.shortcuts.volumeDown": "Volume down",
  "channel.shortcuts.clear": "Clear the {{label}} shortcut",
  "channel.shortcuts.disabledHint": "Turn this on so the shortcuts below actually take effect",
  "channel.processing.section": "Playback processing",
  "volumeRange.title": "Allow above 100%",
  "volumeRange.short": "Above 100%",
  "volumeRange.description": "Lets this slider amplify up to {{max}}%. Off keeps it capped at 100%.",
  "processing.outputMode": "Output mode",
  "processing.headphones": "Headphones",
  "processing.speakers": "Speakers",
  "processing.spatial.title": "Spatial audio",
  "processing.spatial.info": "Headphones use the Aalto University near-field SOFA HRTF to render 7.1 audio.\n\nPerformance emphasizes directional clarity. Immersion adds diffuse room energy.\n\nDistance moves from Close at 0, through neutral at 50, to Far at 100. Its level ranges from +2.5 dB to -2.5 dB.\n\nSelect surround output in the game and disable the game's own HRTF or DTS processing. LFE retains a direct bass path.\n\nSpeakers use a 7.1-to-stereo fold-down instead.",
  "processing.spatial.subtitle": "Give your sound a sense of space.",
  "processing.spatial.front": "Front",
  "processing.spatial.you": "You",
  "processing.spatial.hint": "Select a channel to preview its position",
  "processing.spatial.tuningHeading": "Spatial tuning",
  "processing.spatial.precision": "Precision",
  "processing.spatial.balanced": "Balanced",
  "processing.spatial.near": "Near",
  "processing.spatial.far": "Far",
  "processing.spatial.noteHeadphones": "Binaural 7.1 rendering for headphones.",
  "processing.spatial.noteSpeakers": "Spatial processing for speaker playback.",
  "processing.outputMode.subtitle": "Choose how this channel is heard.",
  "processing.smartVolume.subtitle": "Keep playback levels consistent.",
  "processing.limiter.subtitle": "Keep peaks below your ceiling.",
  "processing.limiter.note": "Sets the maximum output level for this channel.",
  "processing.spatial.stageLabel": "7.1 speaker test",
  "processing.spatial.test": "Test {{speaker}}",
  "processing.spatial.frontLeft": "Front left",
  "processing.spatial.frontCentre": "Front centre",
  "processing.spatial.frontRight": "Front right",
  "processing.spatial.sideLeft": "Side left",
  "processing.spatial.sideRight": "Side right",
  "processing.spatial.rearLeft": "Rear left",
  "processing.spatial.subwoofer": "Subwoofer",
  "processing.spatial.rearRight": "Rear right",
  "processing.spatial.tuning": "Tuning",
  "processing.spatial.performance": "Performance",
  "processing.spatial.immersion": "Immersion",
  "processing.spatial.distance": "Distance",
  "processing.outputInfo": "Headphones add gentle low-frequency crossfeed for hard-panned stereo audio.\n\nSpeakers keep direct stereo.\n\nThis stereo option is not HRTF surround.",
  "processing.smartVolume.title": "Smart volume & boost",
  "processing.smartVolume.infoLabel": "Smart volume and boost",
  "processing.smartVolume.info": "Smart volume balances quiet and loud audio automatically.\n\nVolume boost adjusts the final channel level.",
  "processing.noiseGate": "Noise gate",
  "processing.noiseGate.subtitle": "Silence the background between words.",
  "processing.noiseGate.info": "Silences signals below the threshold, so background sound between words is cut.",
  "processing.compressor": "Compressor",
  "processing.compressor.subtitle": "Even out loud and quiet speech.",
  "processing.compressor.info": "Reduces loud peaks while keeping speech present. Volume boost adjusts the final channel level.",
  "processing.threshold": "Threshold",
  "processing.strength": "Strength",
  "processing.level": "Level",
  "processing.volumeBoost": "Volume boost",
  "processing.limiter": "Volume limiter",
  "processing.limiter.info": "Prevents volume boost and dynamics processing from exceeding the selected ceiling and clipping.",
  "processing.ceiling": "Ceiling",
  "equalizer.title": "Equalizer",
  "equalizer.nativeRequired": "Parametric EQ requires the native PipeWire engine, which isn't running on this system.",
  "equalizer.reset": "Reset EQ",
  "equalizer.resetHint": "Reset the parametric EQ and tone controls",
  "equalizer.resetMicrophone": "Reset microphone EQ",
  "equalizer.resetMicrophoneHint": "Reset microphone EQ to the flat 5-band layout",
  "equalizer.infoLabel": "Equalizer controls",
  "equalizer.info": "Drag a point to move it. Scroll over a point to change its width.\n\nDouble-click empty graph space to add a band. Right-click a point for options.",
  "equalizer.quickTones": "Quick tone controls",
  "equalizer.bass": "Bass",
  "equalizer.bassDetail": "Broad low-frequency tone",
  "equalizer.voice": "Voice",
  "equalizer.voiceDetail": "Broad vocal-presence tone",
  "equalizer.treble": "Treble",
  "equalizer.trebleDetail": "Broad high-frequency tone",
  "equalizer.toneHint": "{{detail}}; this separate tone stage does not move the parametric EQ points",
  "equalizer.preamp": "Preamp",
  "equalizer.advanced": "Advanced band controls",
  "equalizer.bandOne": "{{count}} band",
  "equalizer.bandMany": "{{count}} bands",
  "equalizer.addBand": "Add band",
  "equalizer.band": "Band {{number}}",
  "equalizer.bandType": "Band {{number}} type",
  "equalizer.frequencyLabel": "Band {{number}} frequency in hertz",
  "equalizer.gainLabel": "Band {{number}} gain in decibels",
  "equalizer.widthLabel": "Band {{number}} {{width}}",
  "equalizer.slope": "Slope",
  "equalizer.q": "Q",
  "equalizer.peak": "Peak",
  "equalizer.lowShelf": "Low shelf",
  "equalizer.highShelf": "High shelf",
  "equalizer.lowPass": "Low pass",
  "equalizer.highPass": "High pass",
  "equalizer.passNoGain": "Pass filters have no gain",
  "equalizer.removeBand": "Remove band {{number}}",
  "equalizer.removeBandHint": "Remove band",
  "equalizer.keepOneBand": "The EQ keeps at least one band",
  "equalizer.curveLabel": "EQ frequency response",
  "equalizer.pointHint": "{{frequency}} Hz, {{gain}} dB - drag to move, scroll for width, right-click for options",
  "equalizer.enabled": "EQ enabled",
  "equalizer.disabled": "EQ disabled",
  "equalizer.peakingEq": "Peaking EQ",
  "equalizer.gain": "Gain",
  "equalizer.frequency": "Frequency",
  "equalizer.bandOptions": "Band {{number}} options",
  "equalizer.resetBand": "Reset band",
  "equalizer.deleteBand": "Delete band",
  "microphone.loading": "Loading mic configuration…",
  "microphone.title": "Microphone",
  "microphone.subtitle": "Your voice, fine-tuned.",
  "microphone.primary": "Primary",
  "microphone.addChannel": "Add microphone channel",
  "microphone.deleteChannel": "Delete microphone channel",
  "microphone.currentProfile": "Current profile",
  "microphone.enableForProfile": "Enable the processed microphone for profile “{{profile}}”",
  "microphone.processed": "Processed mic",
  "microphone.listenHint": "Listen to yourself - hear the processed mic to tune the chain (wear headphones)",
  "microphone.input.section": "Input",
  "microphone.preset": "Preset",
  "microphone.gain": "Gain",
  "microphone.gainLabel": "{{microphone}} gain",
  "microphone.device": "Device",
  "microphone.name": "Name",
  "microphone.nameHint": "How other apps list your processed mic",
  "microphone.processing.section": "Processing",
  "microphone.gate.info": "Cuts the microphone noise floor between words.\n\nRaise the threshold to reject more background sound.",
  "microphone.compressor.info": "Evens out loud peaks and quiet speech.\n\nThreshold chooses when compression starts. Ratio controls its strength.",
  "microphone.ratio": "Ratio",
  "microphone.limiter.info": "Applies a hard final ceiling so the processed microphone cannot clip downstream.",
  "microphone.denoise.title": "Noise suppression",
  "microphone.denoise.info": "AI noise suppression (RNNoise) removes steady background sounds such as fans, hum and keyboard noise from your voice, before the EQ and dynamics.\n\nStrength blends your original voice with the cleaned one; very high values can make the voice sound processed. It adds about 10 ms of delay.",
  "microphone.denoise.strength": "Strength",
  "microphone.echo.title": "Echo cancellation",
  "microphone.echo.info": "Removes what your speakers play from the microphone signal, so people on a call do not hear the game or themselves coming back. It is not needed with headphones.\n\nIt compares the microphone with the default output device, so it works best when your speakers are that device. It adds about 10 ms of delay.",
  "microphone.echo.hint": "For speakers - not needed with headphones",
  "microphone.create.title": "New microphone channel",
  "microphone.create.body": "Create another independently processed virtual microphone. One channel is recommended unless your workflow specifically needs separate inputs.",
  "microphone.create.name": "Virtual microphone name",
  "microphone.create.placeholder": "e.g. Harmonics",
  "microphone.create.device": "Input device",
  "microphone.create.processing": "Processing",
  "microphone.create.fresh": "Fresh setup",
  "microphone.create.copy": "Copy {{microphone}}",
  "microphone.create.generic": "microphone",
  "microphone.create.action": "Create microphone",
  "microphone.delete.title": "Delete {{microphone}}?",
  "microphone.delete.action": "Delete microphone",
  "microphone.delete.body": "This removes its virtual input and profile-specific processing. Applications using it will need another microphone selected. This cannot be undone.",
  "microphone.presets.title": "Microphone presets",
  "microphone.presets.hint": "Microphone processing preset",
  "microphone.presets.balanced": "Balanced",
  "microphone.presets.custom": "Custom",
  "microphone.presets.deleteHint": "Delete this preset",
  "microphone.presets.keep": "Keep it",
  "microphone.presets.delete": "Delete preset",
  "microphone.presets.save": "Save current microphone processing",
  "microphone.presets.namePlaceholder": "Preset name…",
  "presets.custom": "Custom",
  "presets.channel": "Channel preset",
  "presets.active": "Preset: {{name}}",
  "presets.confirmDelete": "Confirm delete {{name}}",
  "presets.cancelDelete": "Cancel delete",
  "presets.deleteNamed": "Delete preset {{name}}",
  "presets.bundled": "Bundled EQ presets",
  "presets.thisChannel": "This channel",
  "presets.saveCopy": "Save a copy of this channel",
  "presets.saveCurrent": "Save EQ and all channel processing",
  "presets.namePlaceholder": "Preset name…",
  "presets.saveHint": "Save current EQ and processing as a channel preset",
  "presets.importHint": "Import a preset (paste JSON / AutoEq, or a file)",
  "presets.exportHint": "Export this channel preset to a JSON file",
  "presets.import": "Import",
  "presets.export": "Export",
  "presets.pastePlaceholder": "Paste preset JSON or an AutoEq block:\nPreamp: -6.0 dB\nFilter 1: ON PK Fc 105 Hz Gain -2.4 dB Q 0.70",
  "presets.applyPasted": "Apply pasted",
  "presets.fromFile": "From file…",
  "audioTest.title": "Test",
  "audioTest.action": "Play CC0 action soundtrack",
  "audioTest.footsteps": "Play CC0 footsteps",
  "audioTest.femaleVoice": "Play CC0 female voice",
  "audioTest.maleVoice": "Play CC0 male voice",
  "audioTest.ambient": "Play CC0 ambient soundtrack",
  "audioTest.music": "Play CC0 music",
  "audioTest.silenceError": "The channel test captured silence. Start audio on this channel while Record is active.",
  "audioTest.stopRecording": "Stop recording",
  "audioTest.record": "Record up to {{seconds}} seconds before processing",
  "audioTest.stopPlayback": "Stop playback",
  "audioTest.playWithPeak": "Play your recording through live processing (peak {{peak}} dBFS)",
  "audioTest.play": "Play your recording through the live processing",
  "mixer.loading": "Creating virtual channels…",
  "mixer.group.master": "Master",
  "mixer.group.masterHint": "The overall listening volume - scales every channel's level and mutes them all together, on top of each channel's own volume.",
  "mixer.group.addMix": "Add a mix (capturable source for OBS/recorders)",
  "mixer.group.channels": "Channels",
  "mixer.group.channelsHint": "Playback: apps route into channels; each has its own volume, mute and output device.",
  "mixer.group.addChannel": "Add a channel",
  "mixer.group.microphone": "Mic",
  "mixer.group.microphoneHint": "Your processed microphone. Apps capture the result as the Mixweave microphone.",
  "mixer.group.microphoneDisabledHint": "The processed microphone is disabled for this profile. Open it to configure or enable it.",
  "mixer.group.mixes": "Mixes",
  "mixer.group.mixesHint": "Recordable copies of your channels. In OBS, add a mix as an audio input (mic/aux) - not Desktop Audio.",
  "mixer.channel.create.title": "New channel",
  "mixer.channel.create.placeholder": "Channel name…",
  "mixer.channel.create.icon": "Icon",
  "mixer.channel.create.format": "Audio format",
  "mixer.channel.create.stereo": "Stereo",
  "mixer.channel.create.stereoHint": "Recommended for voice, music and general applications",
  "mixer.channel.create.spatial": "Spatial 7.1",
  "mixer.channel.create.spatialHint": "For games or media that can output surround audio",
  "mixer.channel.create.action": "Create channel",
  "mixer.mix.create.title": "New mix",
  "mixer.mix.create.body": "A mix is a capturable source: pick which channels it carries, then select it by name in OBS or any recorder.",
  "mixer.mix.create.placeholder": "Mix name…",
  "mixer.mix.create.action": "Create mix",
  "mixer.dragReorder": "Drag to reorder",
  "mixer.channel.delete": "Delete channel",
  "mixer.channel.deleteNamed": "Delete channel {{channel}}",
  "mixer.channel.deleteTitle": "Delete “{{channel}}”?",
  "mixer.channel.deleteBody": "Apps routed to this channel return to the default output. Its saved routing is removed.",
  "mixer.channel.changeIcon": "Change icon",
  "mixer.channel.changeIconNamed": "Change icon for {{channel}}",
  "mixer.renameHint": "Double-click to rename",
  "mixer.channel.routedApps": "Applications routed to {{channel}}",
  "mixer.channel.dropApps": "Drop apps here",
  "mixer.channel.dragApp": "Drag {{application}} to another channel, or press Enter to choose one",
  "mixer.channel.releaseToMove": "Release to move",
  "mixer.running": "Running",
  "mixer.routeError": "The dragged application could not be routed.",
  "mixer.unmute": "Unmute",
  "mixer.output.perChannel": "Per-channel",
  "mixer.output.systemResolved": "System default ({{device}})",
  "mixer.output.mixed": "Mixed",
  "mixer.output.default": "Default",
  "mixer.output.failover": "Fail over to another device",
  "mixer.output.failoverHint": "Off: this channel plays only on the device above (or the exact system default) and stays silent if it's gone, instead of failing over to another output.",
  "mixer.hardware.button": "Devices",
  "mixer.hardware.title": "Choose input/output devices and adjust their real level",
  "mixer.hardware.outputs": "Output",
  "mixer.hardware.inputs": "Input",
  "mixer.hardware.none": "No devices found",
  "mixer.hardware.error": "Could not read device levels.",
  "mixer.hardware.useOutput": "Send all channels to this output",
  "mixer.hardware.useInput": "Use this microphone",
  "mixer.hardware.mute": "Mute {{device}}",
  "mixer.hardware.unmute": "Unmute {{device}}",
  "mixer.hardware.level": "{{device}} level",
  "mixer.output.label": "Output: {{output}}",
  "mixer.input.label": "Microphone input: {{input}}",
  "mixer.apps.none": "No apps discovered yet",
  "mixer.microphone.capture": "capture",
  "mixer.microphone.disabled": "disabled",
  "mixer.microphone.renameHint": "Double-click to rename - other apps see this name",
  "mixer.microphone.unmute": "Unmute mic",
  "mixer.microphone.mute": "Mute mic",
  "mixer.microphone.holdToListen": "Hold to listen to your processed mic (hold again to stop)",
  "mixer.microphone.sidetone": "Sidetone - hear your processed mic on the default output",
  "mixer.microphone.openSettings": "Open mic settings",
  "mixer.microphone.enableHint": "Enable this microphone for the active profile",
  "mixer.microphone.clients": "Applications using the microphone",
  "mixer.microphone.noClients": "No apps are using this mic",
  "mixer.microphone.recording": "Recording",
  "mixer.microphone.clientRecording": "{{application}} is recording from this processed mic",
  "mixer.mix.channelOne": "{{count}} channel",
  "mixer.mix.channelMany": "{{count}} channels",
  "mixer.mix.allChannels": "all channels",
  "mixer.mix.allBut": "all but {{count}}",
  "mixer.mix.unrouteError": "The dragged application could not be unrouted.",
  "mixer.mix.delete": "Delete mix",
  "mixer.mix.deleteNamed": "Delete mix {{mix}}",
  "mixer.mix.deleteTitle": "Delete mix “{{mix}}”?",
  "mixer.mix.deleteBody": "Recorders capturing “{{mix}}” will go silent. Channels are unaffected.",
  "mixer.mix.renameHint": "Double-click to rename - recorders see this name",
  "mixer.mix.masterHint": "Scales and mutes every channel's volume together - also always carries every channel for recorders",
  "mixer.mix.masterVolume": "Master volume - the overall level for every channel",
  "mixer.mix.masterMute": "Mute everything (every channel goes silent)",
  "mixer.mix.masterUnmute": "Unmute everything",
  "mixer.mix.chooseChannels": "Choose which channels this mix carries",
  "mixer.mix.autoIncludeHint": "New channels join this mix automatically - keep the ones you don't want unchecked",
  "mixer.mix.autoInclude": "Auto-include new channels",
  "mixer.mix.routing": "Mix routing",
  "mixer.mix.volume": "{{mix}} mix volume",
  "mixer.mix.unmute": "Unmute this mix",
  "mixer.mix.mute": "Mute this mix (recorders hear silence)",
  "mixer.mix.monitor": "Monitor - hear what this mix carries on the default output",
  "mixer.mix.waitingApps": "Applications waiting to be routed",
  "mixer.mix.carriedChannels": "Channels carried by {{mix}}",
  "mixer.mix.appsToRoute": "Apps to be routed",
  "mixer.mix.allRouted": "All active apps are routed",
  "mixer.mix.dragApp": "Drag {{application}} to a channel",
  "mixer.mix.sourceHint": "Select “{{mix}}” as an audio source in OBS or any recorder",
  "mixer.options.button": "Mixer options",
  "mixer.options.titleStreamerOn": "Mixer options · Streamer mode on",
  "mixer.options.streamerMode": "Streamer mode",
  "mixer.options.streamerModeDesc": "Separate personal and stream volume, with independent mute controls.",
  "streamer.personal": "Personal",
  "streamer.stream": "Stream",
  "streamer.personalVolumeLabel": "{{name}} - personal volume",
  "streamer.streamVolumeLabel": "{{name}} - stream volume",
  "streamer.personalMute": "Mute {{name}}'s personal output",
  "streamer.personalUnmute": "Unmute {{name}}'s personal output",
  "streamer.streamMute": "Mute {{name}}'s stream output",
  "streamer.streamUnmute": "Unmute {{name}}'s stream output",
  "streamer.personalMonitor": "Listen to {{name}}'s personal mix",
  "streamer.streamMonitor": "Listen to {{name}}'s stream mix",
  "streamer.shortcutsUnavailable": "Per-output shortcuts aren't available yet",
  "profiles.loading": "Loading profiles…",
  "profiles.title": "Profiles",
  "profiles.description": "Create, activate and manage complete audio setups",
  "profiles.library.title": "Your profiles",
  "profiles.savedOne": "{{count}} saved profile",
  "profiles.savedMany": "{{count}} saved profiles",
  "profiles.search": "Search profiles or applications",
  "profiles.clearSearch": "Clear search",
  "profiles.active": "Active",
  "profiles.renameNamed": "Rename {{profile}}",
  "profiles.protectedHint": "This fallback profile is always kept",
  "profiles.keepOne": "Keep at least one profile",
  "profiles.deleteNamed": "Delete {{profile}}",
  "profiles.protectedLabel": "{{profile}} is the protected fallback profile",
  "profiles.noMatches": "No matching profiles",
  "profiles.new": "New profile",
  "profiles.audioProfile": "Audio profile",
  "profiles.generic": "Profile",
  "profiles.openMixer": "Open Mixer",
  "profiles.activateSelected": "Activate selected profile",
  "profiles.channels.saved": "{{count}} saved channels",
  "profiles.disabled": "Disabled",
  "profiles.applications.description": "Programs that activate {{profile}} when they start",
  "profiles.thisProfile": "this profile",
  "profiles.applications.add": "Add application",
  "profiles.automationDisabled.title": "Automatic switching is disabled",
  "profiles.automationDisabled.body": "Enable it in Settings to use application links.",
  "profiles.openSettings": "Open Settings",
  "profiles.link.disable": "Disable this application link",
  "profiles.link.enable": "Enable this application link",
  "profiles.application.remove": "Remove {{application}}",
  "profiles.application.removeHint": "Remove application",
  "profiles.applications.none": "No linked applications",
  "profiles.applications.manual": "This profile is activated manually.",
  "profiles.application.moveQuestion": "{{application}} currently activates {{from}}. Move it to {{to}}?",
  "profiles.application.moveTitle": "Move application?",
  "profiles.application.move": "Move application",
  "profiles.application.keep": "Keep current profile",
  "profiles.application.choose": "Choose application executable",
  "profiles.create.name": "Profile name",
  "profiles.create.placeholder": "e.g. Competitive gaming",
  "profiles.create.startWith": "Start with",
  "profiles.create.fresh": "Fresh setup",
  "profiles.create.freshHint": "Start with the default channels",
  "profiles.create.copy": "Copy an existing profile",
  "profiles.create.copyHint": "Reuse its current audio setup",
  "profiles.create.copySource": "Profile to copy",
  "profiles.create.enableMic": "Enable microphone",
  "profiles.create.enableMicHint": "Create the processed Mixweave microphone with this profile",
  "profiles.create.action": "Create and activate",
  "profiles.delete.title": "Delete profile “{{profile}}”?",
  "profiles.delete.action": "Delete profile",
  "profiles.delete.body": "This permanently deletes the profile and all of its application links. Its saved channel layout, levels, routing, outputs, EQ and mixes cannot be recovered.",
  "profiles.delete.activeBody": "This is the active profile, so Mixweave will activate another profile before deleting it.",
  "profiles.rename.title": "Rename “{{profile}}”",
  "profiles.rename.action": "Rename profile",
  "profiles.menu.autoLoads": "auto-loads with {{device}}",
  "profiles.menu.autoLoadHint": "Auto-load when a device connects",
  "profiles.menu.autoSwitchSettings": "Auto-switch settings for {{profile}}",
  "profiles.menu.deleteLabel": "Delete profile {{profile}}",
  "profiles.menu.triggerHint": "Auto-load when this device connects:",
  "profiles.menu.noAutoSwitch": "No auto-switch",
  "profiles.menu.manage": "Manage profiles",
  "balance.hint": "Balance - center is both at 100%; double-click to recenter",
  "balance.pickSide": "{{channel}} - click to pick the channel on this side",
  "balance.label": "{{first}} and {{second}} balance",
  "balance.values": "{{first}} {{firstValue}}%, {{second}} {{secondValue}}%",
  "balance.slideHint": "{{first}} {{firstValue}}% / {{second}} {{secondValue}}% - drag or scroll to balance; scroll up favors {{first}}, down favors {{second}}. Shift: fine adjustment. Double-click: center",
  "meters.disabledHint": "Live meters are disabled in Settings",
  "meters.peakHint": "Peak level in dBFS - tick at −6, red above −3, light latches on clipping",
  "onboarding.flow.apps": "Applications",
  "onboarding.flow.channels": "Channels",
  "onboarding.flow.ears": "Your ears",
  "onboarding.flow.mixes": "Mixes",
  "onboarding.flow.recorder": "OBS / recorder",
  "onboarding.preview.game": "Game",
  "onboarding.preview.chat": "Chat",
  "onboarding.preview.media": "Media",
  "onboarding.preview.streamMix": "Stream mix",
  "onboarding.preview.running": "Running now",
  "onboarding.preview.playing": "Playing audio",
  "onboarding.preview.browser": "Browser",
  "onboarding.preview.routeRemembered": "Routes are remembered next time",
  "onboarding.preview.gaming": "Gaming",
  "onboarding.preview.everyday": "Everyday",
  "onboarding.preview.streaming": "Streaming",
  "onboarding.preview.autoSwitch": "Switches automatically",
  "onboarding.preview.profileSaved": "Channels, processing and routing saved together",
  "onboarding.preview.readyInApps": "Ready to select in voice and recording apps",
  "onboarding.progress": "{{current}} of {{total}}",
  "onboarding.progressGoTo": "Go to step {{current}} of {{total}}",
  "onboarding.setup.title": "Build your audio setup",
  "onboarding.setup.body": "Channels keep game, chat and media separate. Set their levels and outputs in Mixer, and create mixes when OBS or another recorder needs its own feed.",
  "onboarding.apps.title": "Route games and apps",
  "onboarding.apps.body": "Open Apps or drag a running app onto a Mixer channel. Mixweave remembers where that app belongs the next time it starts.",
  "onboarding.profiles.title": "Keep complete profiles",
  "onboarding.profiles.body": "Profiles remember channels, levels, routing, outputs, EQ, mixes and microphone settings. Manage them on Profiles, and optionally link a game or app to activate one automatically.",
  "onboarding.microphone.title": "Process your microphone",
  "onboarding.microphone.body": "Optional: shape your mic with a noise gate, compressor and limiter. Then choose the Mixweave microphone in Discord, OBS or another voice app.",
  "onboarding.replay.title": "That's the tour",
  "onboarding.replay.body": "Channels, apps, profiles and the mic are all live - your setup is untouched.",
  "onboarding.choice.title": "How do you want to start?",
  "onboarding.choice.body": "Either way you can add, rename or delete channels whenever - this just lays out your first board.",
  "onboarding.choice.ready.title": "Set up a board for me",
  "onboarding.choice.ready.body": "Game, Chat, Media and Aux - ready to drop apps onto",
  "onboarding.choice.custom.title": "I'll build my own",
  "onboarding.choice.custom.body": "One Main channel - add the rest as you go",
  "onboarding.dialogLabel": "Welcome to Mixweave",
} as const;

export type TranslationKey = keyof typeof ENGLISH_TRANSLATIONS;
export const ENGLISH_LOCALE = "en";
export const LANGUAGE_PACK_VERSION = 1;

export type TextDirection = "ltr" | "rtl";
export type InterpolationValue = string | number | boolean;
export type InterpolationVariables = Readonly<Record<string, InterpolationValue>>;
export type LocalePreference = { mode: "system" } | { mode: "locale"; locale: string };

export interface LanguagePackMetadata {
  version: 1;
  locale: string;
  name: string;
  nativeName: string;
  direction: TextDirection;
}

export interface LanguagePack extends LanguagePackMetadata {
  translations: Partial<Record<TranslationKey, TranslationValue>>;
}

type PluralCategory = Intl.LDMLPluralRule;
type TranslationValue = string | Partial<Record<PluralCategory, string>>;

export interface LanguagePackValidationResult {
  pack: LanguagePack;
  warnings: string[];
}

export interface AvailableLocale extends LanguagePackMetadata {
  source: "bundled" | "custom";
}

const MAX_PACK_KEYS = 2_000;
const MAX_LABEL_LENGTH = 80;
const MAX_TRANSLATION_LENGTH = 4_000;
const MAX_VALIDATION_WARNINGS = 50;
const PLURAL_CATEGORIES = new Set<PluralCategory>(["zero", "one", "two", "few", "many", "other"]);
const LOCALE_PATTERN = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
const TRANSLATION_KEY_PATTERN = /^[a-z][a-zA-Z0-9]*(?:\.[a-z][a-zA-Z0-9]*)+$/;
const INTERPOLATION_PATTERN = /{{\s*([A-Za-z][A-Za-z0-9_]*)\s*}}/g;
const DISALLOWED_TEXT_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]|<\/?[A-Za-z][^>]*>/;
const englishKeys = new Set<string>(Object.keys(ENGLISH_TRANSLATIONS));
const registeredPacks = new Map<string, LanguagePack>();
const bundledPacks = new Map<string, LanguagePack>();
const registryListeners = new Set<() => void>();
let registryRevision = 0;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function canonicalLocale(locale: string): string {
  try {
    return Intl.getCanonicalLocales(locale)[0] ?? locale;
  } catch {
    throw new Error(`Invalid language locale: ${locale}`);
  }
}

function validateLabel(value: unknown, field: "name" | "nativeName"): string {
  if (typeof value !== "string") throw new Error(`Language pack ${field} must be text.`);
  const label = value.trim();
  if (!label || Array.from(label).length > MAX_LABEL_LENGTH || DISALLOWED_TEXT_PATTERN.test(label)) {
    throw new Error(`Language pack ${field} is invalid.`);
  }
  return label;
}

function interpolationNames(template: string): Set<string> {
  const names = new Set<string>();
  for (const match of template.matchAll(INTERPOLATION_PATTERN)) names.add(match[1]);
  return names;
}

function sameNames(left: Set<string>, right: Set<string>): boolean {
  return left.size === right.size && [...left].every((name) => right.has(name));
}

export function validateLanguagePackMetadata(value: unknown): LanguagePackMetadata {
  if (!isPlainObject(value)) throw new Error("Language pack metadata must be an object.");
  const allowed = new Set(["version", "locale", "name", "nativeName", "direction"]);
  if (Object.keys(value).some((key) => !allowed.has(key))) throw new Error("Language pack metadata contains an unsupported field.");
  if (value.version !== LANGUAGE_PACK_VERSION) throw new Error("Language pack version is unsupported.");
  if (typeof value.locale !== "string" || !LOCALE_PATTERN.test(value.locale)) throw new Error("Language pack locale is invalid.");
  const locale = canonicalLocale(value.locale);
  if (locale.toLowerCase() === ENGLISH_LOCALE || locale.toLowerCase().startsWith(`${ENGLISH_LOCALE}-`)) {
    throw new Error("Custom language packs cannot replace bundled English.");
  }
  if (value.direction !== "ltr" && value.direction !== "rtl") throw new Error("Language pack direction must be ltr or rtl.");
  return {
    version: LANGUAGE_PACK_VERSION,
    locale,
    name: validateLabel(value.name, "name"),
    nativeName: validateLabel(value.nativeName, "nativeName"),
    direction: value.direction,
  };
}

function validateTranslationText(key: TranslationKey, value: unknown): string | null {
  if (typeof value !== "string" || !value.trim() || Array.from(value).length > MAX_TRANSLATION_LENGTH) return null;
  if (DISALLOWED_TEXT_PATTERN.test(value)) return null;
  return sameNames(interpolationNames(value), interpolationNames(ENGLISH_TRANSLATIONS[key])) ? value : null;
}

function validateTranslationsWithWarnings(value: unknown) {
  if (!isPlainObject(value)) throw new Error("Language pack translations must be an object.");
  const entries = Object.entries(value);
  if (entries.length > MAX_PACK_KEYS) throw new Error("Language pack contains too many translations.");
  const translations: Partial<Record<TranslationKey, TranslationValue>> = {};
  const warnings: string[] = [];
  for (const [key, translation] of entries) {
    if (!TRANSLATION_KEY_PATTERN.test(key) || !englishKeys.has(key)) {
      warnings.push(`Ignored unknown translation key: ${key}`);
      continue;
    }
    const typedKey = key as TranslationKey;
    const text = validateTranslationText(typedKey, translation);
    if (text !== null) {
      translations[typedKey] = text;
      continue;
    }
    if (isPlainObject(translation) && interpolationNames(ENGLISH_TRANSLATIONS[typedKey]).has("count")) {
      const forms: Partial<Record<PluralCategory, string>> = {};
      for (const [category, form] of Object.entries(translation)) {
        if (PLURAL_CATEGORIES.has(category as PluralCategory)) {
          const validated = validateTranslationText(typedKey, form);
          if (validated !== null) forms[category as PluralCategory] = validated;
        }
      }
      if (forms.other && Object.keys(forms).length === Object.keys(translation).length) {
        translations[typedKey] = forms;
        continue;
      }
    }
    warnings.push(`Ignored ${key}: use valid text, or plural forms with a valid 'other' form and English interpolation variables.`);
  }
  if (warnings.length > MAX_VALIDATION_WARNINGS) {
    const remaining = warnings.length - MAX_VALIDATION_WARNINGS;
    return { translations, warnings: [...warnings.slice(0, MAX_VALIDATION_WARNINGS), `${remaining} additional invalid translation entries were ignored.`] };
  }
  return { translations, warnings };
}

export function validateLanguagePackWithWarnings(value: unknown): LanguagePackValidationResult {
  if (!isPlainObject(value)) throw new Error("Language pack must be an object.");
  const allowed = new Set(["version", "locale", "name", "nativeName", "direction", "translations"]);
  if (Object.keys(value).some((key) => !allowed.has(key))) throw new Error("Language pack contains an unsupported field.");
  const metadata = validateLanguagePackMetadata({
    version: value.version,
    locale: value.locale,
    name: value.name,
    nativeName: value.nativeName,
    direction: value.direction,
  });
  const { translations, warnings } = validateTranslationsWithWarnings(value.translations);
  return { pack: { ...metadata, translations }, warnings };
}

export function validateLanguagePack(value: unknown): LanguagePack {
  return validateLanguagePackWithWarnings(value).pack;
}

export function registerCustomLanguagePack(value: unknown): LanguagePack {
  const pack = validateLanguagePack(value);
  registeredPacks.set(pack.locale.toLowerCase(), pack);
  registryRevision += 1;
  registryListeners.forEach((listener) => listener());
  return pack;
}

/** Registers translations shipped inside the app. Custom packs for the same locale override them key by key. */
export function registerBundledLanguagePacks(values: readonly unknown[]): void {
  for (const value of values) {
    const { pack, warnings } = validateLanguagePackWithWarnings(value);
    if (warnings.length > 0) throw new Error(`Bundled language pack ${pack.locale} is invalid: ${warnings[0]}`);
    bundledPacks.set(pack.locale.toLowerCase(), pack);
  }
  registryRevision += 1;
  registryListeners.forEach((listener) => listener());
}

function findPack(locale: string): LanguagePack | undefined {
  const key = locale.toLowerCase();
  return registeredPacks.get(key) ?? bundledPacks.get(key);
}

export function clearCustomLanguagePacks(): void {
  if (registeredPacks.size === 0) return;
  registeredPacks.clear();
  registryRevision += 1;
  registryListeners.forEach((listener) => listener());
}

export function replaceCustomLanguagePacks(values: readonly unknown[]): LanguagePack[] {
  const packs = values.map(validateLanguagePack);
  const next = new Map<string, LanguagePack>();
  for (const pack of packs) {
    const key = pack.locale.toLowerCase();
    if (next.has(key)) throw new Error(`Language locale is duplicated after canonicalization: ${pack.locale}`);
    next.set(key, pack);
  }
  registeredPacks.clear();
  next.forEach((pack, locale) => registeredPacks.set(locale, pack));
  registryRevision += 1;
  registryListeners.forEach((listener) => listener());
  return packs;
}

export function subscribeLanguagePacks(listener: () => void): () => void {
  registryListeners.add(listener);
  return () => registryListeners.delete(listener);
}

export function getLanguagePackRevision(): number {
  return registryRevision;
}

export function listAvailableLocales(): AvailableLocale[] {
  const packs = new Map<string, AvailableLocale>();
  for (const [key, pack] of bundledPacks) packs.set(key, { ...localeInfo(pack), source: "bundled" });
  for (const [key, pack] of registeredPacks) packs.set(key, { ...localeInfo(pack), source: "custom" });
  return [
    { version: 1, locale: ENGLISH_LOCALE, name: "English", nativeName: "English", direction: "ltr", source: "bundled" },
    ...[...packs.values()].sort((left, right) => left.nativeName.localeCompare(right.nativeName)),
  ];
}

function localeInfo({ version, locale, name, nativeName, direction }: LanguagePack): LanguagePackMetadata {
  return { version, locale, name, nativeName, direction };
}

function findRegisteredLocale(requestedLocale: string): string | null {
  let canonical: string;
  try {
    canonical = canonicalLocale(requestedLocale);
  } catch {
    return null;
  }
  if (canonical.toLowerCase() === ENGLISH_LOCALE || canonical.toLowerCase().startsWith("en-")) return ENGLISH_LOCALE;
  const exact = findPack(canonical);
  if (exact) return exact.locale;
  const parts = canonical.toLowerCase().split("-");
  while (parts.length > 1) {
    parts.pop();
    const parent = findPack(parts.join("-"));
    if (parent) return parent.locale;
  }
  return null;
}

export function resolveLocale(preference: LocalePreference, systemLocales: readonly string[] = []): string {
  const requested = preference.mode === "locale" ? [preference.locale] : systemLocales;
  for (const locale of requested) {
    const matched = findRegisteredLocale(locale);
    if (matched) return matched;
  }
  return ENGLISH_LOCALE;
}

export function directionForLocale(locale: string): TextDirection {
  if (locale.toLowerCase() === ENGLISH_LOCALE) return "ltr";
  return findPack(locale)?.direction ?? "ltr";
}

export function translate(locale: string, key: TranslationKey, variables: InterpolationVariables = {}): string {
  const translated = registeredPacks.get(locale.toLowerCase())?.translations[key]
    ?? bundledPacks.get(locale.toLowerCase())?.translations[key];
  const template = typeof translated === "string"
    ? translated
    : translated && typeof variables.count === "number"
      ? translated[new Intl.PluralRules(locale).select(variables.count)] ?? translated.other ?? ENGLISH_TRANSLATIONS[key]
      : ENGLISH_TRANSLATIONS[key];
  return template.replace(INTERPOLATION_PATTERN, (placeholder, name: string) => (
    Object.prototype.hasOwnProperty.call(variables, name) ? String(variables[name]) : placeholder
  ));
}
