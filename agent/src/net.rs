//! Safety checks for anything that came from a web page.
use std::net::IpAddr;

/// Origins allowed to talk to the agent. `dev` also allows localhost for development builds only.
pub fn origin_ok(origin: &str, dev: bool) -> bool {
    let o = origin.trim_end_matches('/');
    if o == "https://auzslab.in" { return true; }
    if let Some(h) = o.strip_prefix("https://") { if let Some(sub) = h.strip_suffix(".auzslab.in") { return !sub.is_empty() && sub.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'.'); } }
    dev && (o.starts_with("http://localhost") || o.starts_with("http://127.0.0.1"))
}
/// A network printer must be an IP address on this computer's own network, so a web page cannot use the agent to reach the internet.
pub fn private_ip(host: &str) -> Option<IpAddr> {
    let ip: IpAddr = host.parse().ok()?;
    let ok = match ip {
        IpAddr::V4(v) => v.is_private() || v.is_loopback() || v.is_link_local(),
        IpAddr::V6(v) => v.is_loopback() || (v.segments()[0] & 0xfe00) == 0xfc00 || (v.segments()[0] & 0xffc0) == 0xfe80,
    };
    if ok { Some(ip) } else { None }
}
/// Printer names are passed as program arguments (never through a shell) and still limited to harmless characters.
pub fn printer_name_ok(n: &str) -> bool { !n.is_empty() && n.len() <= 120 && n.chars().all(|c| c.is_alphanumeric() || " ._-()".contains(c)) && !n.starts_with('-') }
