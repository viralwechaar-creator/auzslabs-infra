use auzslab_agent::{db::Db, net, start, Config};
use base64::Engine;
use serde_json::{json, Value};
use std::io::{Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::{Arc, Mutex};
use std::time::Duration;

fn http(addr: SocketAddr, method: &str, path: &str, origin: Option<&str>, token: Option<&str>, body: Option<&str>) -> (u16, Value) {
    let mut s = TcpStream::connect(addr).unwrap(); s.set_read_timeout(Some(Duration::from_secs(10))).unwrap();
    let b = body.unwrap_or("");
    let mut r = format!("{method} {path} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\nContent-Length: {}\r\n", b.len());
    if let Some(o) = origin { r += &format!("Origin: {o}\r\n"); } if let Some(t) = token { r += &format!("Authorization: Bearer {t}\r\n"); }
    r += "Content-Type: application/json\r\n\r\n"; s.write_all(r.as_bytes()).unwrap(); s.write_all(b.as_bytes()).unwrap();
    let mut out = String::new(); let _ = s.read_to_string(&mut out);
    let code: u16 = out.split(' ').nth(1).and_then(|c| c.parse().ok()).unwrap_or(0);
    let js = out.split("\r\n\r\n").nth(1).unwrap_or(""); (code, serde_json::from_str(js).unwrap_or(json!({})))
}
const APP: &str = "https://app.auzslab.in";
struct T { addr: SocketAddr, token: String, dir: std::path::PathBuf }
fn boot(name: &str) -> T {
    let dir = std::env::temp_dir().join(format!("auzagent-{name}-{}", std::process::id())); let _ = std::fs::remove_dir_all(&dir); std::fs::create_dir_all(&dir).unwrap();
    let code: Arc<Mutex<String>> = Arc::new(Mutex::new(String::new())); let c2 = code.clone();
    let (_s, addr) = start(&dir.join("a.db"), "127.0.0.1:0", Config { dev: false, test_devices: true, on_code: Box::new(move |c| *c2.lock().unwrap() = c.to_string()) }).unwrap();
    assert_eq!(http(addr, "POST", "/v1/pair/start", Some(APP), None, Some("{}")).0, 200);
    let c = code.lock().unwrap().clone();
    let (st, j) = http(addr, "POST", "/v1/pair/confirm", Some(APP), None, Some(&json!({"code": c}).to_string())); assert_eq!(st, 200);
    T { addr, token: j["token"].as_str().unwrap().to_string(), dir }
}
fn wait_state(t: &T, id: i64, want: &str) -> Value { for _ in 0..60 { let (_, j) = http(t.addr, "GET", &format!("/v1/jobs/{id}"), Some(APP), Some(&t.token), None); if j["state"] == want { return j; } std::thread::sleep(Duration::from_millis(150)); } panic!("job {id} never reached {want}") }
fn b64(b: &[u8]) -> String { base64::engine::general_purpose::STANDARD.encode(b) }

#[test] fn only_status_is_open_and_foreign_websites_are_refused() {
    let t = boot("open");
    assert_eq!(http(t.addr, "GET", "/v1/status", None, None, None).0, 200);
    assert_eq!(http(t.addr, "GET", "/v1/devices", None, Some(&t.token), None).0, 403, "no Origin");
    assert_eq!(http(t.addr, "GET", "/v1/status", Some("https://evil.example"), None, None).0, 403, "foreign site");
    assert_eq!(http(t.addr, "GET", "/v1/status", Some("https://auzslab.in.evil.example"), None, None).0, 403, "look-alike");
    assert_eq!(http(t.addr, "GET", "/v1/devices", Some(APP), None, None).0, 401, "no token");
    assert_eq!(http(t.addr, "GET", "/v1/devices", Some(APP), Some("bad"), None).0, 401);
    assert_eq!(http(t.addr, "GET", "/v1/devices", Some("https://other.auzslab.in"), Some(&t.token), None).0, 401, "token belongs to the website that paired");
    assert_eq!(http(t.addr, "GET", "/v1/devices", Some(APP), Some(&t.token), None).0, 200);
    assert_eq!(http(t.addr, "OPTIONS", "/v1/print", Some(APP), None, None).0, 204);
}
#[test] fn pairing_needs_the_code_and_locks_after_five_wrong_guesses() {
    let dir = std::env::temp_dir().join(format!("auzagent-pair-{}", std::process::id())); let _ = std::fs::remove_dir_all(&dir); std::fs::create_dir_all(&dir).unwrap();
    let code = Arc::new(Mutex::new(String::new())); let c2 = code.clone();
    let (_s, a) = start(&dir.join("a.db"), "127.0.0.1:0", Config { dev: false, test_devices: false, on_code: Box::new(move |c| *c2.lock().unwrap() = c.to_string()) }).unwrap();
    assert_eq!(http(a, "POST", "/v1/pair/confirm", Some(APP), None, Some(r#"{"code":"123456"}"#)).0, 403, "no pairing started");
    http(a, "POST", "/v1/pair/start", Some(APP), None, Some("{}")); let real = code.lock().unwrap().clone();
    let wrong = if real == "000000" { "111111" } else { "000000" };
    for _ in 0..5 { assert_eq!(http(a, "POST", "/v1/pair/confirm", Some(APP), None, Some(&json!({"code": wrong}).to_string())).0, 403); }
    assert_eq!(http(a, "POST", "/v1/pair/confirm", Some(APP), None, Some(&json!({"code": real}).to_string())).0, 403, "locked after 5 wrong guesses even with the right code");
    assert_eq!(http(a, "GET", "/v1/status", None, None, None).1["paired"], false);
}
#[test] fn network_printers_must_be_on_this_network() {
    let t = boot("net"); let add = |h: &str| http(t.addr, "POST", "/v1/devices/manual", Some(APP), Some(&t.token), Some(&json!({"type":"network","name":"P","host":h,"port":9100}).to_string())).0;
    assert_eq!(add("8.8.8.8"), 400); assert_eq!(add("example.com"), 400); assert_eq!(add("192.168.1.50"), 200); assert_eq!(add("127.0.0.1"), 200);
    assert!(net::origin_ok("https://shop.auzslab.in", false) && !net::origin_ok("http://localhost:3000", false) && net::origin_ok("http://localhost:3000", true));
    assert!(net::printer_name_ok("Canon LBP6030B") && !net::printer_name_ok("-o evil") && !net::printer_name_ok("a;rm -rf /") && !net::printer_name_ok("$(x)"));
}
#[test] fn a_job_with_the_same_key_prints_once_and_bytes_arrive_unchanged() {
    let t = boot("idem"); let out = t.dir.join("printer.bin");
    let (_, d) = http(t.addr, "POST", "/v1/devices/manual", Some(APP), Some(&t.token), Some(&json!({"type":"file","name":"Simulated","path": out.to_str().unwrap()}).to_string())); let id = d["id"].as_str().unwrap().to_string();
    let bytes = vec![0x1b, 0x40, b'H', b'i', 0x0a, 0x1d, 0x56, 66, 0];
    let p = |k: &str| http(t.addr, "POST", "/v1/print", Some(APP), Some(&t.token), Some(&json!({"deviceId": id, "idemKey": k, "format":"raw", "data": b64(&bytes)}).to_string())).1;
    let a = p("bill-1"); let b = p("bill-1"); assert_eq!(a["duplicate"], false); assert_eq!(b["duplicate"], true); assert_eq!(a["id"], b["id"]);
    let j = wait_state(&t, a["id"].as_i64().unwrap(), "sent"); assert_eq!(j["bytesSent"], true);
    assert_eq!(std::fs::read(&out).unwrap(), bytes);
    assert_eq!(http(t.addr, "POST", "/v1/print", Some(APP), Some(&t.token), Some(&json!({"deviceId":"sys:Nope; rm","idemKey":"x","data":b64(&bytes)}).to_string())).0, 404);
    assert_eq!(http(t.addr, "POST", "/v1/print", Some(APP), Some(&t.token), Some(&json!({"deviceId": id, "idemKey":"y","data":"!!notbase64"}).to_string())).0, 400);
    let (_, dg) = http(t.addr, "GET", "/v1/diagnostics", Some(APP), Some(&t.token), None); assert_eq!(dg["confirmedPrinting"], false);
}
#[test] fn a_network_printer_receives_the_bytes_and_an_unreachable_one_fails_safely_then_retries() {
    let t = boot("tcp"); let l = TcpListener::bind("127.0.0.1:0").unwrap(); let port = l.local_addr().unwrap().port();
    let got = Arc::new(Mutex::new(Vec::new())); let g2 = got.clone(); let h = std::thread::spawn(move || { let (mut s, _) = l.accept().unwrap(); let mut v = Vec::new(); s.read_to_end(&mut v).unwrap(); *g2.lock().unwrap() = v; });
    let (_, d) = http(t.addr, "POST", "/v1/devices/manual", Some(APP), Some(&t.token), Some(&json!({"type":"network","name":"Thermal","host":"127.0.0.1","port":port}).to_string())); let id = d["id"].as_str().unwrap();
    let (_, r) = http(t.addr, "POST", "/v1/print", Some(APP), Some(&t.token), Some(&json!({"deviceId": id, "idemKey":"n1","data": b64(b"HELLO")}).to_string())); wait_state(&t, r["id"].as_i64().unwrap(), "sent"); h.join().unwrap();
    assert_eq!(&*got.lock().unwrap(), b"HELLO");
    // nothing listening: fails with nothing sent, so a plain retry is allowed
    let dead = { let l = TcpListener::bind("127.0.0.1:0").unwrap(); l.local_addr().unwrap().port() };
    let (_, d2) = http(t.addr, "POST", "/v1/devices/manual", Some(APP), Some(&t.token), Some(&json!({"type":"network","name":"Off","host":"127.0.0.1","port":dead}).to_string()));
    let (_, r2) = http(t.addr, "POST", "/v1/print", Some(APP), Some(&t.token), Some(&json!({"deviceId": d2["id"], "idemKey":"n2","data": b64(b"X")}).to_string()));
    let f = wait_state(&t, r2["id"].as_i64().unwrap(), "failed"); assert_eq!(f["bytesSent"], false); assert!(f["attempts"].as_i64().unwrap() >= 1);
    assert_eq!(http(t.addr, "POST", &format!("/v1/jobs/{}/retry", r2["id"]), Some(APP), Some(&t.token), Some("{}")).0, 200);
}
#[test] fn uncertain_jobs_are_never_retried_without_force_and_survive_a_restart() {
    let dir = std::env::temp_dir().join(format!("auzagent-db-{}", std::process::id())); let _ = std::fs::remove_dir_all(&dir); std::fs::create_dir_all(&dir).unwrap(); let p = dir.join("a.db");
    let (id, id2);
    { let d = Db::open(&p).unwrap(); id = d.enqueue("k1", "dev", "raw", b"abc").unwrap().0; d.set_job(id, "sending", None, false); id2 = d.enqueue("k2", "dev", "raw", b"z").unwrap().0; }
    let d = Db::open(&p).unwrap(); d.recover(); // the agent restarted while job 1 was being sent
    let j = d.job(id).unwrap(); assert_eq!(j["state"], "failed"); assert_eq!(j["bytesSent"], true);
    assert!(d.retry(id, false).is_err(), "uncertain job needs an explicit force"); assert!(d.retry(id, true).is_ok());
    assert_eq!(d.job(id2).unwrap()["state"], "queued", "untouched jobs are still waiting after the restart");
    assert!(d.cancel(id2)); assert!(d.retry(id2, false).is_err());
}
#[test] fn oversized_requests_are_refused() {
    let t = boot("big"); let big = "a".repeat(3 * 1024 * 1024);
    assert_eq!(http(t.addr, "POST", "/v1/print", Some(APP), Some(&t.token), Some(&big)).0, 413);
}
