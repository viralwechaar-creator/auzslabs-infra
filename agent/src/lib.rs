//! AUZslab Agent core: authenticated local API on 127.0.0.1, persistent print queue, device list.
pub mod db;
pub mod net;
pub mod print;

use base64::Engine;
use db::Db;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tiny_http::{Header, Method, Request, Response, Server};

pub const VERSION: &str = env!("CARGO_PKG_VERSION");
const MAX_BODY: usize = 2 * 1024 * 1024;

pub struct Config { pub dev: bool, pub test_devices: bool, pub on_code: Box<dyn Fn(&str) + Send + Sync> }
struct Pending { code: String, origin: String, made: Instant, tries: u32 }
impl State {
    pub fn paired(&self) -> bool { self.db.lock().unwrap().paired() }
    pub fn waiting_jobs(&self) -> usize { self.db.lock().unwrap().jobs(200).iter().filter(|j| j["state"] == "queued" || j["state"] == "sending").count() }
    pub fn failed_jobs(&self) -> usize { self.db.lock().unwrap().jobs(50).iter().filter(|j| j["state"] == "failed").count() }
}
pub struct State { db: Mutex<Db>, cfg: Config, pending: Mutex<Option<Pending>> }

fn sha(s: &str) -> String { Sha256::digest(s.as_bytes()).iter().map(|b| format!("{b:02x}")).collect() }
fn hdr(k: &str, v: &str) -> Header { Header::from_bytes(k.as_bytes(), v.as_bytes()).unwrap() }
fn header(r: &Request, name: &str) -> Option<String> { r.headers().iter().find(|h| h.field.as_str().as_str().eq_ignore_ascii_case(name)).map(|h| h.value.as_str().to_string()) }

pub fn start(db_path: &std::path::Path, addr: &str, cfg: Config) -> std::io::Result<(Arc<State>, std::net::SocketAddr)> {
    let db = Db::open(db_path).map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e.to_string()))?; db.recover();
    let server = Server::http(addr).map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e.to_string()))?;
    let local = server.server_addr().to_ip().unwrap();
    let st = Arc::new(State { db: Mutex::new(db), cfg, pending: Mutex::new(None) });
    let s2 = st.clone(); std::thread::spawn(move || { for req in server.incoming_requests() { let s = s2.clone(); std::thread::spawn(move || handle(&s, req)); } });
    let s3 = st.clone(); std::thread::spawn(move || worker(&s3));
    Ok((st, local))
}

fn respond(req: Request, status: u16, body: Value, origin: Option<&str>) {
    let mut r = Response::from_string(body.to_string()).with_status_code(status).with_header(hdr("Content-Type", "application/json")).with_header(hdr("Cache-Control", "no-store"));
    if let Some(o) = origin { r = r.with_header(hdr("Access-Control-Allow-Origin", o)).with_header(hdr("Vary", "Origin")).with_header(hdr("Access-Control-Allow-Headers", "authorization, content-type")).with_header(hdr("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")).with_header(hdr("Access-Control-Allow-Private-Network", "true")); }
    let _ = req.respond(r);
}

fn handle(st: &State, mut req: Request) {
    let origin = header(&req, "origin");
    let path = req.url().split('?').next().unwrap_or("").to_string();
    let method = req.method().clone();
    // A browser page from any other site is refused outright; programs without an Origin header can only see /v1/status.
    let allowed = match &origin { Some(o) => net::origin_ok(o, st.cfg.dev), None => false };
    if origin.is_some() && !allowed { return respond(req, 403, json!({"error":"This website is not allowed to use the agent"}), None); }
    let o = origin.as_deref().filter(|_| allowed);
    if method == Method::Options { return respond(req, 204, json!({}), o); }
    if method == Method::Get && path == "/v1/status" { let p = st.db.lock().unwrap().paired(); return respond(req, 200, json!({"agent":"AUZslab Agent","version":VERSION,"paired":p,"os":std::env::consts::OS}), o); }
    if origin.is_none() { return respond(req, 403, json!({"error":"Origin required"}), None); }
    let origin_s = origin.clone().unwrap();
    // read body with a hard limit
    let mut body = Vec::new();
    { use std::io::Read; if let Some(len) = req.body_length() { if len > MAX_BODY { return respond(req, 413, json!({"error":"Request too large"}), o); } } let _ = req.as_reader().take(MAX_BODY as u64 + 1).read_to_end(&mut body); if body.len() > MAX_BODY { return respond(req, 413, json!({"error":"Request too large"}), o); } }
    let j: Value = if body.is_empty() { json!({}) } else { match serde_json::from_slice(&body) { Ok(v) => v, Err(_) => return respond(req, 400, json!({"error":"Not valid JSON"}), o) } };

    // pairing: the agent shows a 6-digit code to the person at this computer; entering it in the web app proves they are here
    if method == Method::Post && path == "/v1/pair/start" {
        let code = format!("{:06}", rand::random::<u32>() % 1_000_000);
        *st.pending.lock().unwrap() = Some(Pending { code: code.clone(), origin: origin_s.clone(), made: Instant::now(), tries: 0 });
        (st.cfg.on_code)(&code); st.db.lock().unwrap().audit(&origin_s, "pair_start", "");
        return respond(req, 200, json!({"ok":true,"message":"Enter the 6-digit code shown by the AUZslab Agent"}), o);
    }
    if method == Method::Post && path == "/v1/pair/confirm" {
        let given = j["code"].as_str().unwrap_or("");
        let mut g = st.pending.lock().unwrap();
        let ok = match g.as_mut() { Some(p) => { p.tries += 1; p.tries <= 5 && p.made.elapsed() < Duration::from_secs(300) && p.origin == origin_s && given.len() == 6 && p.code == given } None => false };
        if !ok { if g.as_ref().map(|p| p.tries >= 5 || p.made.elapsed() >= Duration::from_secs(300)).unwrap_or(false) { *g = None; } return respond(req, 403, json!({"error":"That code is not right or has expired. Start pairing again."}), o); }
        *g = None; drop(g);
        let mut raw = [0u8; 32]; for b in raw.iter_mut() { *b = rand::random(); }
        let token: String = raw.iter().map(|b| format!("{b:02x}")).collect();
        let db = st.db.lock().unwrap(); if db.add_pairing(&sha(&token), &origin_s).is_err() { return respond(req, 500, json!({"error":"Could not save the pairing"}), o); }
        db.audit(&origin_s, "paired", ""); return respond(req, 200, json!({"token": token}), o);
    }

    // everything below needs a pairing token that was issued to THIS website
    let tok = header(&req, "authorization").and_then(|a| a.strip_prefix("Bearer ").map(|s| s.to_string())).unwrap_or_default();
    let who = st.db.lock().unwrap().pairing_origin(&sha(&tok));
    if who.as_deref() != Some(origin_s.as_str()) { return respond(req, 401, json!({"error":"Not paired"}), o); }
    let db = || st.db.lock().unwrap();

    match (method, path.as_str()) {
        (Method::Get, "/v1/devices") => {
            let mut list: Vec<Value> = Vec::new(); let mut warn = None;
            match print::discover() { Ok(v) => for s in v { list.push(json!({"id": format!("sys:{}", s.name), "kind":"printer", "source":"system", "name": s.name, "connection": s.connection})); } Err(e) => warn = Some(e) }
            for d in db().devices() { list.push(json!({"id": d.0, "kind": "printer", "source":"manual", "type": d.1, "name": d.2, "host": d.3, "port": d.4, "connection": if d.1 == "network" { "network" } else { "manual" }})); }
            respond(req, 200, json!({"devices": list, "warning": warn}), o)
        }
        (Method::Post, "/v1/devices/manual") => {
            let kind = j["type"].as_str().unwrap_or(""); let name = j["name"].as_str().unwrap_or("").trim().to_string();
            if name.is_empty() || name.len() > 80 { return respond(req, 400, json!({"error":"Give the printer a name"}), o); }
            let id = format!("man:{:08x}", rand::random::<u32>());
            let r = match kind {
                "network" => { let host = j["host"].as_str().unwrap_or(""); let port = j["port"].as_i64().unwrap_or(9100); if net::private_ip(host).is_none() { return respond(req, 400, json!({"error":"Use the printer's IP address on this network (for example 192.168.1.50)"}), o); } if !(1..=65535).contains(&port) { return respond(req, 400, json!({"error":"Bad port"}), o); } db().add_device(&id, "network", &name, Some(host), Some(port), None) }
                "file" if st.cfg.test_devices => { let p = j["path"].as_str().unwrap_or(""); if p.is_empty() { return respond(req, 400, json!({"error":"path needed"}), o); } db().add_device(&id, "file", &name, None, None, Some(p)) }
                _ => return respond(req, 400, json!({"error":"Unknown device type"}), o),
            };
            if r.is_err() { return respond(req, 500, json!({"error":"Could not save the device"}), o); }
            db().audit(&origin_s, "device_add", &name); respond(req, 200, json!({"id": id}), o)
        }
        (Method::Delete, p) if p.starts_with("/v1/devices/") => { let id = &p["/v1/devices/".len()..]; let n = db().remove_device(id); respond(req, if n > 0 { 200 } else { 404 }, json!({"ok": n > 0}), o) }
        (Method::Post, "/v1/print") => {
            let dev = j["deviceId"].as_str().unwrap_or(""); let key = j["idemKey"].as_str().unwrap_or(""); let fmt = j["format"].as_str().unwrap_or("raw");
            if key.is_empty() || key.len() > 120 { return respond(req, 400, json!({"error":"idemKey is required"}), o); }
            if fmt != "raw" && fmt != "pdf" { return respond(req, 400, json!({"error":"format must be raw or pdf"}), o); }
            let data = match base64::engine::general_purpose::STANDARD.decode(j["data"].as_str().unwrap_or("")) { Ok(d) if !d.is_empty() && d.len() <= MAX_BODY => d, _ => return respond(req, 400, json!({"error":"data must be base64 of 1 byte to 2 MB"}), o) };
            let known = dev.starts_with("sys:") && net::printer_name_ok(&dev[4..]) || db().device(dev).is_some();
            if !known { return respond(req, 404, json!({"error":"Unknown printer"}), o); }
            let queued = db().enqueue(key, dev, fmt, &data);
            match queued { Ok((id, dup)) => { db().audit(&origin_s, "print", &format!("{dev} {} bytes", data.len())); respond(req, 200, json!({"id": id, "duplicate": dup, "state": "queued"}), o) } Err(_) => respond(req, 500, json!({"error":"Could not queue the job"}), o) }
        }
        (Method::Get, "/v1/jobs") => { let l = db().jobs(100); respond(req, 200, json!({"jobs": l}), o) }
        (Method::Get, p) if p.starts_with("/v1/jobs/") => match p["/v1/jobs/".len()..].parse::<i64>().ok().and_then(|i| db().job(i)) { Some(j) => respond(req, 200, j, o), None => respond(req, 404, json!({"error":"Job not found"}), o) },
        (Method::Post, p) if p.starts_with("/v1/jobs/") && p.ends_with("/cancel") => { let id = p["/v1/jobs/".len()..p.len() - 7].parse::<i64>().unwrap_or(-1); let ok = db().cancel(id); respond(req, if ok { 200 } else { 409 }, json!({"ok": ok}), o) }
        (Method::Post, p) if p.starts_with("/v1/jobs/") && p.ends_with("/retry") => { let id = p["/v1/jobs/".len()..p.len() - 6].parse::<i64>().unwrap_or(-1); match db().retry(id, j["force"].as_bool().unwrap_or(false)) { Ok(()) => respond(req, 200, json!({"ok":true}), o), Err(m) => respond(req, 409, json!({"error": m}), o) } }
        (Method::Get, "/v1/diagnostics") => { let d = db(); respond(req, 200, json!({"version": VERSION, "os": std::env::consts::OS, "arch": std::env::consts::ARCH, "jobs": d.jobs(20), "devices": d.devices().len(), "confirmedPrinting": false, "note": "A job marked sent was accepted by the printer or spooler. The agent cannot confirm paper came out."}), o) }
        (Method::Post, "/v1/unpair") => { db().revoke_all(); db().audit(&origin_s, "unpair", ""); respond(req, 200, json!({"ok":true}), o) }
        _ => respond(req, 404, json!({"error":"Not found"}), o),
    }
}

/// Sends queued jobs one at a time, in order. Nothing is held in memory: a restart picks the queue up again.
fn worker(st: &State) {
    loop {
        let job = st.db.lock().unwrap().next_queued();
        let Some((id, dev, fmt, data)) = job else { std::thread::sleep(Duration::from_millis(150)); continue };
        st.db.lock().unwrap().set_job(id, "sending", None, false);
        let device = if dev.starts_with("sys:") { None } else { st.db.lock().unwrap().device(&dev) };
        let mut attempt = 0;
        let result = loop {
            attempt += 1;
            let r = if let Some(d) = &device { match d.1.as_str() { "network" => print::send_network(d.3.as_deref().unwrap_or(""), d.4.unwrap_or(9100) as u16, &data), "file" if st.cfg.test_devices => print::send_file(d.5.as_deref().unwrap_or(""), &data), _ => Err(print::SendError::NotSent("Unsupported device".into())) } } else { print::send_system(&dev[4..], &fmt, &data) };
            // only a failure where nothing reached the printer is tried again by itself
            match r { Err(print::SendError::NotSent(m)) if attempt < 3 && !m.starts_with("Unsafe") => std::thread::sleep(Duration::from_millis(400)), other => break other }
        };
        let d = st.db.lock().unwrap();
        match result { Ok(()) => d.set_job(id, "sent", None, true), Err(print::SendError::NotSent(m)) => d.set_job(id, "failed", Some(&m), false), Err(print::SendError::Uncertain(m)) => d.set_job(id, "failed", Some(&m), true) }
    }
}
