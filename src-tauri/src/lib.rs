use serde_json::{json, Value};
use std::{fs, path::PathBuf, sync::Mutex};
use tauri::{AppHandle, Manager, State};
use std::io::Write;
use tauri_plugin_dialog::{DialogExt, FilePath};
use tauri_plugin_fs::{FsExt, OpenOptions};
#[cfg(desktop)]
use tauri_plugin_opener::OpenerExt;

const DATA_FILE: &str = "dodota-data.json";
const LEGACY_DATA_FILE: &str = "daftar-data.json";

struct LastBackup(Mutex<String>);
#[cfg(desktop)]
struct TrayItems {
    show: tauri::menu::MenuItem<tauri::Wry>,
    quit: tauri::menu::MenuItem<tauri::Wry>,
    tray: tauri::tray::TrayIcon<tauri::Wry>,
}

fn is_en(lang: Option<&str>) -> bool {
    matches!(lang, Some("en"))
}

fn is_safe_id(s: &str) -> bool {
    !s.is_empty() && s.len() <= 64 && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

fn is_safe_receipt_name(s: &str) -> bool {
    let Some((stem, ext)) = s.rsplit_once('.') else { return false };
    is_safe_id(stem) && matches!(ext, "jpg" | "jpeg" | "png" | "webp")
}

fn base64_decode(input: &str) -> Result<Vec<u8>, String> {
    let clean: Vec<u8> = input.bytes().filter(|b| !b.is_ascii_whitespace()).collect();
    if clean.len() % 4 != 0 {
        return Err("invalid base64 length".into());
    }
    let val = |b: u8| -> Result<u8, String> {
        match b {
            b'A'..=b'Z' => Ok(b - b'A'),
            b'a'..=b'z' => Ok(b - b'a' + 26),
            b'0'..=b'9' => Ok(b - b'0' + 52),
            b'+' => Ok(62),
            b'/' => Ok(63),
            _ => Err("invalid base64 character".into()),
        }
    };
    let mut out = Vec::with_capacity(clean.len() * 3 / 4);
    for chunk in clean.chunks_exact(4) {
        let (a, b) = (val(chunk[0])?, val(chunk[1])?);
        let pad2 = chunk[2] == b'=';
        let pad3 = chunk[3] == b'=';
        let c = if pad2 { 0 } else { val(chunk[2])? };
        let d = if pad3 { 0 } else { val(chunk[3])? };
        out.push((a << 2) | (b >> 4));
        if !pad2 { out.push((b << 4) | (c >> 2)); }
        if !pad3 { out.push((c << 6) | d); }
    }
    Ok(out)
}

fn base64_encode(bytes: &[u8]) -> String {
    const TBL: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let b0 = chunk[0] as usize;
        let b1 = *chunk.get(1).unwrap_or(&0) as usize;
        let b2 = *chunk.get(2).unwrap_or(&0) as usize;
        out.push(TBL[b0 >> 2] as char);
        out.push(TBL[((b0 & 3) << 4) | (b1 >> 4)] as char);
        out.push(if chunk.len() > 1 { TBL[((b1 & 15) << 2) | (b2 >> 6)] as char } else { '=' });
        out.push(if chunk.len() > 2 { TBL[b2 & 63] as char } else { '=' });
    }
    out
}

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let d = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    Ok(d)
}

fn today() -> String {
    // days since epoch -> YYYY-MM-DD (UTC is fine for backup naming)
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0) as i64;
    let z = secs / 86400 + 719468;
    let era = z.div_euclid(146097);
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + if m <= 2 { 1 } else { 0 };
    format!("{y:04}-{m:02}-{d:02}")
}

#[tauri::command]
fn load_data(app: AppHandle) -> Result<Option<Value>, String> {
    let dir = data_dir(&app)?;
    let file = dir.join(DATA_FILE);
    #[allow(unused_mut)]
    let mut candidates = vec![file.clone(), dir.join(LEGACY_DATA_FILE)];
    // one-time migration from the old Electron/Daftar versions (%APPDATA%\Daftar)
    #[cfg(desktop)]
    if let Ok(roaming) = app.path().data_dir() {
        candidates.push(roaming.join("ir.daftar.app").join(LEGACY_DATA_FILE));
        candidates.push(roaming.join("Daftar").join(LEGACY_DATA_FILE));
    }
    for (i, p) in candidates.iter().enumerate() {
        if let Ok(text) = fs::read_to_string(p) {
            match serde_json::from_str::<Value>(&text) {
                Ok(v) => {
                    if i > 0 {
                        let _ = fs::write(&file, &text);
                    }
                    return Ok(Some(v));
                }
                Err(_) if i == 0 => {
                    let _ = fs::copy(p, p.with_extension("json.corrupt"));
                }
                Err(_) => {}
            }
        }
    }
    Ok(None)
}

#[tauri::command]
fn save_data(app: AppHandle, data: Value, last: State<LastBackup>) -> Result<bool, String> {
    let dir = data_dir(&app)?;
    let file = dir.join(DATA_FILE);
    let tmp = dir.join("dodota-data.json.tmp");
    fs::write(&tmp, serde_json::to_string(&data).map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())?;
    fs::rename(&tmp, &file).map_err(|e| e.to_string())?;

    // one automatic backup per day, keep the latest 14
    let day = today();
    let mut lb = last.0.lock().unwrap_or_else(|e| e.into_inner());
    if *lb != day {
        *lb = day.clone();
        let bdir = dir.join("backups");
        if fs::create_dir_all(&bdir).is_ok() {
            let _ = fs::copy(&file, bdir.join(format!("backup-{day}.json")));
            if let Ok(rd) = fs::read_dir(&bdir) {
                let mut names: Vec<PathBuf> = rd
                    .filter_map(|e| e.ok().map(|e| e.path()))
                    .filter(|p| p.file_name().map_or(false, |n| n.to_string_lossy().starts_with("backup-")))
                    .collect();
                names.sort();
                let extra = names.len().saturating_sub(14);
                for p in names.into_iter().take(extra) {
                    let _ = fs::remove_file(p);
                }
            }
        }
    }
    Ok(true)
}

#[tauri::command]
async fn export_file(app: AppHandle, content: String, default_name: String, kind: String, lang: Option<String>) -> Result<Value, String> {
    let title = if is_en(lang.as_deref()) { "Save export" } else { "ذخیره خروجی" };
    let mut dlg = app.dialog().file().set_title(title).set_file_name(&default_name);
    dlg = if kind == "csv" {
        dlg.add_filter("CSV (Excel)", &["csv"])
    } else {
        dlg.add_filter("JSON", &["json"])
    };
    #[cfg(desktop)]
    if let Ok(docs) = app.path().document_dir() {
        dlg = dlg.set_directory(docs);
    }
    let Some(fp) = dlg.blocking_save_file() else { return Ok(json!({ "ok": false })) };
    let shown = fp.to_string();
    let mut opts = OpenOptions::new();
    opts.write(true).create(true).truncate(true);
    let mut f = app.fs().open(fp, opts).map_err(|e| e.to_string())?;
    f.write_all(content.as_bytes()).map_err(|e| e.to_string())?;
    Ok(json!({ "ok": true, "filePath": shown }))
}

#[tauri::command]
async fn import_file(app: AppHandle, lang: Option<String>) -> Result<Value, String> {
    let title = if is_en(lang.as_deref()) { "Select file to import" } else { "انتخاب فایل برای ورود" };
    let picked = app
        .dialog()
        .file()
        .set_title(title)
        .add_filter("JSON / CSV", &["json", "csv"])
        .blocking_pick_file();
    let Some(fp) = picked else { return Ok(json!({ "ok": false })) };
    let name = file_name(&fp);
    let bytes = app.fs().read(fp).map_err(|e| e.to_string())?;
    let content = String::from_utf8_lossy(&bytes).to_string();
    let ext = if content.trim_start_matches('\u{feff}').trim_start().starts_with('{') { ".json" } else { ".csv" };
    Ok(json!({ "ok": true, "name": name, "ext": ext, "content": content }))
}

fn file_name(fp: &FilePath) -> String {
    let raw = match fp {
        FilePath::Path(p) => p.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default(),
        FilePath::Url(u) => u.path_segments().and_then(|mut s| s.next_back()).unwrap_or("").to_string(),
    };
    // content URIs end with e.g. "primary%3ADownload%2Fbackup.json"
    let decoded = percent_decode(&raw);
    decoded.rsplit(['/', ':']).next().unwrap_or("").to_string()
}

fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).to_string()
}


// Native biometric support on Android and iOS.
#[cfg(mobile)]
#[tauri::command]
fn biometric_available(app: AppHandle) -> Result<bool, String> {
    use tauri_plugin_biometric::BiometricExt;
    let status = app.biometric().status().map_err(|e| e.to_string())?;
    Ok(status.is_available)
}

#[cfg(not(mobile))]
#[tauri::command]
fn biometric_available() -> Result<bool, String> {
    Ok(false)
}

#[cfg(mobile)]
#[tauri::command]
fn biometric_verify(app: AppHandle, lang: Option<String>) -> Result<bool, String> {
    use tauri_plugin_biometric::{AuthOptions, BiometricExt};
    let en = is_en(lang.as_deref());
    let options = AuthOptions {
        allow_device_credential: true,
        cancel_title: Some(if en { "Cancel" } else { "لغو" }.to_string()),
        fallback_title: None,
        title: Some(if en { "Unlock DoDoTa" } else { "ورود به دودوتا" }.to_string()),
        subtitle: Some(if en { "Verify your identity to open the app." } else { "برای باز کردن برنامه هویت خود را تأیید کنید." }.to_string()),
        confirmation_required: Some(false),
        // Encryption fields are unused for sign-in-only biometric authentication.
        data_to_encrypt: None,
        data_to_decrypt: None,
    };
    app.biometric()
        .authenticate(if en { "Verify identity to unlock DoDoTa" } else { "تأیید هویت برای ورود به دودوتا" }.to_string(), options)
        .map(|_| true)
        .map_err(|e| e.to_string())
}

#[cfg(not(mobile))]
#[tauri::command]
fn biometric_verify(_lang: Option<String>) -> Result<bool, String> {
    Ok(false)
}

// Windows Hello integration for desktop Windows builds.
#[cfg(windows)]
#[tauri::command]
fn windows_hello_available() -> Result<bool, String> {
    use windows::Security::Credentials::UI::{UserConsentVerifier, UserConsentVerifierAvailability};
    let operation = UserConsentVerifier::CheckAvailabilityAsync().map_err(|e| e.to_string())?;
    let availability = operation.join().map_err(|e| e.to_string())?;
    Ok(availability == UserConsentVerifierAvailability::Available)
}

#[cfg(not(windows))]
#[tauri::command]
fn windows_hello_available() -> Result<bool, String> {
    Ok(false)
}

#[cfg(windows)]
#[tauri::command]
fn windows_hello_verify(window: tauri::WebviewWindow, lang: Option<String>) -> Result<bool, String> {
    use windows::core::HSTRING;
    use windows::Security::Credentials::UI::{UserConsentVerifier, UserConsentVerificationResult};

    let _ = window;
    let msg = if is_en(lang.as_deref()) {
        "Verify your identity with Windows Hello to unlock DoDoTa."
    } else {
        "برای باز کردن دودوتا، هویت خود را با Windows Hello تأیید کنید."
    };
    let message = HSTRING::from(msg);
    let result = UserConsentVerifier::RequestVerificationAsync(&message)
        .map_err(|e| e.to_string())?
        .join()
        .map_err(|e| e.to_string())?;
    Ok(result == UserConsentVerificationResult::Verified)
}

#[cfg(not(windows))]
#[tauri::command]
fn windows_hello_verify(_lang: Option<String>) -> Result<bool, String> {
    Ok(false)
}

#[tauri::command]
fn save_receipt(app: AppHandle, id: String, data_url: String) -> Result<String, String> {
    if !is_safe_id(&id) {
        return Err("invalid receipt id".into());
    }
    let (header, b64) = data_url.split_once(',').ok_or_else(|| "invalid data url".to_string())?;
    let ext = match header {
        "data:image/jpeg;base64" => "jpg",
        "data:image/png;base64" => "png",
        "data:image/webp;base64" => "webp",
        _ => return Err("unsupported receipt format".into()),
    };
    let bytes = base64_decode(b64)?;
    if bytes.is_empty() || bytes.len() > 2 * 1024 * 1024 {
        return Err("receipt size out of range".into());
    }
    let rdir = data_dir(&app)?.join("receipts");
    fs::create_dir_all(&rdir).map_err(|e| e.to_string())?;
    let name = format!("{id}.{ext}");
    fs::write(rdir.join(&name), bytes).map_err(|e| e.to_string())?;
    Ok(name)
}

#[tauri::command]
fn load_receipt(app: AppHandle, file_name: String) -> Result<Option<String>, String> {
    if !is_safe_receipt_name(&file_name) {
        return Err("invalid receipt file name".into());
    }
    let path = data_dir(&app)?.join("receipts").join(&file_name);
    let Ok(bytes) = fs::read(path) else { return Ok(None) };
    let mime = match file_name.rsplit_once('.').map(|(_, e)| e) {
        Some("png") => "image/png",
        Some("webp") => "image/webp",
        _ => "image/jpeg",
    };
    Ok(Some(format!("data:{mime};base64,{}", base64_encode(&bytes))))
}

#[tauri::command]
fn delete_receipt(app: AppHandle, file_name: String) -> Result<(), String> {
    if !is_safe_receipt_name(&file_name) {
        return Err("invalid receipt file name".into());
    }
    let path = data_dir(&app)?.join("receipts").join(&file_name);
    if path.exists() {
        fs::remove_file(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn set_tray_lang(app: AppHandle, lang: String) -> Result<(), String> {
    #[cfg(desktop)]
    if let Some(items) = app.try_state::<TrayItems>() {
        let en = is_en(Some(lang.as_str()));
        let _ = items.show.set_text(if en { "Show DoDoTa" } else { "نمایش دودوتا" });
        let _ = items.quit.set_text(if en { "Quit" } else { "خروج کامل" });
        let _ = items.tray.set_tooltip(Some(if en { "DoDoTa" } else { "دودوتا" }));
    }
    #[cfg(not(desktop))]
    let _ = (app, lang);
    Ok(())
}

#[tauri::command]
fn open_external_url(app: AppHandle, url: String) -> Result<(), String> {
    if !url.starts_with("https://github.com/nonnoqteh/DoDoTa") {
        return Err("unsupported url".into());
    }
    #[cfg(desktop)]
    {
        app.opener().open_url(url, None::<String>).map_err(|e| e.to_string())
    }
    #[cfg(mobile)]
    {
        let _ = (app, url);
        Err("open url from browser".into())
    }
}

#[tauri::command]
fn open_data_folder(app: AppHandle) -> Result<(), String> {
    #[cfg(desktop)]
    {
        let dir = data_dir(&app)?;
        app.opener()
            .open_path(dir.to_string_lossy().to_string(), None::<String>)
            .map_err(|e| e.to_string())
    }
    #[cfg(mobile)]
    {
        let _ = app;
        Err("not available on mobile".into())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default();
    #[cfg(desktop)]
    {
        builder = builder
            .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.unminimize();
                    let _ = w.set_focus();
                }
            }))
            .plugin(tauri_plugin_opener::init());
    }
    builder = builder.plugin(tauri_plugin_notification::init());
    #[cfg(mobile)]
    { builder = builder.plugin(tauri_plugin_biometric::init()); }
    builder
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(LastBackup(Mutex::new(String::new())))
        .setup(|app| {
            #[cfg(desktop)]
            if let Some(window) = app.get_webview_window("main") {
                let state_file = app.path().app_data_dir().ok().map(|dir| dir.join("window-state.json"));
                if let Some(path) = state_file.as_ref() {
                    let was_maximized = fs::read_to_string(path)
                        .ok()
                        .and_then(|raw| serde_json::from_str::<Value>(&raw).ok())
                        .and_then(|value| value.get("maximized").and_then(Value::as_bool))
                        .unwrap_or(false);
                    if was_maximized {
                        let _ = window.maximize();
                    }
                    let event_window = window.clone();
                    let path = path.clone();
                    window.on_window_event(move |event| {
                        if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                            api.prevent_close();
                            let _ = event_window.hide();
                        }
                        if matches!(event, tauri::WindowEvent::Resized(_) | tauri::WindowEvent::CloseRequested { .. }) {
                            if let Ok(maximized) = event_window.is_maximized() {
                                if let Some(parent) = path.parent() {
                                    let _ = fs::create_dir_all(parent);
                                }
                                let _ = fs::write(&path, json!({ "maximized": maximized }).to_string());
                            }
                        }
                    });
                }
            }

            #[cfg(desktop)]
            {
                use tauri::menu::{Menu, MenuItem};
                use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

                let show = MenuItem::with_id(app, "show", "نمایش دودوتا", true, None::<&str>)?;
                let quit = MenuItem::with_id(app, "quit", "خروج کامل", true, None::<&str>)?;
                let menu = Menu::with_items(app, &[&show, &quit])?;
                let mut tray = TrayIconBuilder::new()
                    .menu(&menu)
                    .tooltip("دودوتا")
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app, event| match event.id().as_ref() {
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.unminimize();
                                let _ = window.set_focus();
                            }
                        }
                        "quit" => app.exit(0),
                        _ => {}
                    })
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click {
                            button: MouseButton::Left,
                            button_state: MouseButtonState::Up,
                            ..
                        } = event {
                            let app = tray.app_handle();
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.unminimize();
                                let _ = window.set_focus();
                            }
                        }
                    });
                if let Some(icon) = app.default_window_icon() {
                    tray = tray.icon(icon.clone());
                }
                let built = tray.build(app)?;
                app.manage(TrayItems { show, quit, tray: built });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![load_data, save_data, export_file, import_file, save_receipt, load_receipt, delete_receipt, set_tray_lang, open_external_url, open_data_folder, windows_hello_available, windows_hello_verify, biometric_available, biometric_verify])
        .run(tauri::generate_context!())
        .expect("error while running DoDoTa");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn base64_round_trip() {
        let raw = b"DoDoTa-receipt-bytes-123!";
        let enc = base64_encode(raw);
        let dec = base64_decode(&enc).unwrap();
        assert_eq!(dec, raw);
    }

    #[test]
    fn receipt_name_validation() {
        assert!(is_safe_receipt_name("tx_123-abc.jpg"));
        assert!(is_safe_receipt_name("a1.png"));
        assert!(!is_safe_receipt_name("../secret.jpg"));
        assert!(!is_safe_receipt_name("bad.exe"));
        assert!(!is_safe_receipt_name("a/b.jpg"));
    }

    #[test]
    fn percent_decode_content_uri() {
        assert_eq!(percent_decode("primary%3ADownload%2Fbackup.json"), "primary:Download/backup.json");
    }
}
