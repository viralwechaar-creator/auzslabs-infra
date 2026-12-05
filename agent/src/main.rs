#![cfg_attr(all(windows, feature = "tray", not(debug_assertions)), windows_subsystem = "windows")]
use std::path::PathBuf;
fn data_dir() -> PathBuf {
    let base = std::env::var_os("AUZ_AGENT_DIR").map(PathBuf::from).or_else(|| if cfg!(windows) { std::env::var_os("APPDATA").map(|p| PathBuf::from(p).join("AUZslabAgent")) } else if cfg!(target_os = "macos") { std::env::var_os("HOME").map(|h| PathBuf::from(h).join("Library/Application Support/AUZslabAgent")) } else { std::env::var_os("XDG_DATA_HOME").map(|p| PathBuf::from(p).join("auzslab-agent")).or_else(|| std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".local/share/auzslab-agent"))) }).unwrap_or_else(|| PathBuf::from("."));
    let _ = std::fs::create_dir_all(&base); base
}
#[cfg(feature = "tray")]
mod tray;
fn has_display() -> bool { cfg!(any(windows, target_os = "macos")) || std::env::var_os("DISPLAY").is_some() || std::env::var_os("WAYLAND_DISPLAY").is_some() }
fn main() {
    let dev = std::env::var("AUZ_AGENT_DEV").is_ok();
    let shown: std::sync::Arc<std::sync::Mutex<Option<(String, std::time::Instant)>>> = Default::default(); let s2 = shown.clone();
    let cfg = auzslab_agent::Config { dev, test_devices: std::env::var("AUZ_AGENT_TEST").is_ok(), on_code: Box::new(move |c| { *s2.lock().unwrap() = Some((c.to_string(), std::time::Instant::now())); println!("\n  AUZslab Agent pairing code: {c}\n  Enter it in the AUZslab app to connect this computer.\n") }) };
    let addr = std::env::var("AUZ_AGENT_ADDR").unwrap_or_else(|_| "127.0.0.1:47821".into());
    if !addr.starts_with("127.0.0.1:") { eprintln!("The agent only listens on 127.0.0.1"); std::process::exit(2); }
    match auzslab_agent::start(&data_dir().join("agent.db"), &addr, cfg) {
        Ok((s, a)) => {
            println!("AUZslab Agent {} listening on http://{a}", auzslab_agent::VERSION);
            #[cfg(feature = "tray")]
            if std::env::var_os("AUZ_AGENT_NOTRAY").is_none() && has_display() { tray::run(s, shown, a.to_string()); }
            let _ = (&s, &shown); loop { std::thread::sleep(std::time::Duration::from_secs(3600)); }
        }
        Err(e) => { eprintln!("Could not start: {e}"); std::process::exit(1); }
    }
}
