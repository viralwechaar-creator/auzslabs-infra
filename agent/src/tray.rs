//! System tray: status, pairing code, start-with-sign-in (only if the person turns it on), open AUZslab, quit.
use auzslab_agent::{State, VERSION};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tao::event_loop::{ControlFlow, EventLoopBuilder};
use tray_icon::menu::{CheckMenuItem, Menu, MenuEvent, MenuItem, PredefinedMenuItem};
use tray_icon::{Icon, TrayIconBuilder};

pub type Code = Arc<Mutex<Option<(String, Instant)>>>;

/// 32x32 brand mark drawn in code (black tile, white stroke and two squares), so no image file ships with the program.
fn icon() -> Icon {
    let n = 32usize; let mut px = vec![0u8; n * n * 4];
    for y in 0..n { for x in 0..n {
        let (cx, cy) = (x as f32 - 15.5, y as f32 - 15.5); let r = 7.0f32; // rounded square mask
        let (ax, ay) = (cx.abs() - (15.5 - r), cy.abs() - (15.5 - r)); let inside = ax.max(0.0).hypot(ay.max(0.0)) <= r;
        let i = (y * n + x) * 4; if !inside { continue; }
        let stroke = ((x as i32 - 24) + (y as i32 - 8)).abs() <= 1 && x > 8 && x < 25 && y > 7 && y < 25; // slanted stroke
        let sq = (x >= 7 && x < 13 && y >= 19 && y < 25) || (x >= 14 && x < 20 && y >= 14 && y < 20);
        let v = if stroke || sq { 255 } else { 0 }; px[i] = v; px[i + 1] = v; px[i + 2] = v; px[i + 3] = 255;
        if sq && x >= 14 { px[i] = 194; px[i + 1] = 24; px[i + 2] = 63; } // the wine square
    } }
    Icon::from_rgba(px, n as u32, n as u32).expect("icon")
}

fn launcher() -> Option<auto_launch::AutoLaunch> {
    let exe = std::env::current_exe().ok()?; auto_launch::AutoLaunchBuilder::new().set_app_name("AUZslab Agent").set_app_path(exe.to_str()?).build().ok()
}

pub fn run(state: Arc<State>, code: Code, addr: String) -> ! {
    let ev = EventLoopBuilder::new().build();
    let menu = Menu::new();
    let status = MenuItem::new(format!("AUZslab Agent {VERSION}"), false, None);
    let pair = MenuItem::new("Not paired yet", false, None);
    let jobs = MenuItem::new("No print jobs waiting", false, None);
    let open_i = MenuItem::new("Open AUZslab", true, None);
    let folder = MenuItem::new("Open data folder", true, None);
    let al = launcher(); let start = CheckMenuItem::new("Start when I sign in", al.is_some(), al.as_ref().and_then(|a| a.is_enabled().ok()).unwrap_or(false), None);
    let quit = MenuItem::new("Quit", true, None);
    let _ = menu.append_items(&[&status, &pair, &jobs, &PredefinedMenuItem::separator(), &open_i, &folder, &start, &PredefinedMenuItem::separator(), &quit]);
    let tray = TrayIconBuilder::new().with_menu(Box::new(menu)).with_tooltip(format!("AUZslab Agent - listening on {addr}")).with_icon(icon()).build().expect("tray icon");
    let ids = (open_i.id().clone(), folder.id().clone(), start.id().clone(), quit.id().clone());
    let dir = std::env::var_os("AUZ_AGENT_DIR").map(std::path::PathBuf::from);
    ev.run(move |_e, _t, flow| {
        let _keep = &tray;
        *flow = ControlFlow::WaitUntil(Instant::now() + Duration::from_millis(700));
        while let Ok(m) = MenuEvent::receiver().try_recv() {
            if m.id == ids.3 { std::process::exit(0); }
            if m.id == ids.0 { let _ = open::that("https://app.auzslab.in/hw-setup.html"); }
            if m.id == ids.1 { if let Some(d) = &dir { let _ = open::that(d); } }
            if m.id == ids.2 { if let Some(a) = &al { if start.is_checked() { let _ = a.enable(); } else { let _ = a.disable(); } } }
        }
        // a pairing code is shown for 5 minutes, then the line goes back to its normal text
        let c = code.lock().unwrap().clone();
        pair.set_text(match c { Some((c, t)) if t.elapsed() < Duration::from_secs(300) => format!("Pairing code: {c}"), _ => if state.paired() { "Paired with your account".into() } else { "Not paired yet".into() } });
        let (w, f) = (state.waiting_jobs(), state.failed_jobs());
        jobs.set_text(if f > 0 { format!("{f} print job(s) failed - open AUZslab to retry") } else if w > 0 { format!("{w} print job(s) waiting") } else { "No print jobs waiting".to_string() });
    })
}
