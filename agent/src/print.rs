//! Printer adapters: discovery and sending. Windows, macOS and Linux each have their own way; only what is verified is claimed.
use std::io::Write;
use std::net::{SocketAddr, TcpStream};
use std::process::Command;
use std::time::Duration;

pub struct Sys { pub name: String, pub connection: String }

#[cfg(not(windows))]
pub fn discover() -> Result<Vec<Sys>, String> {
    // CUPS (macOS and Linux). `lpstat -v` prints "device for NAME: URI".
    let out = Command::new("lpstat").arg("-v").output().map_err(|_| "CUPS (lpstat) is not available on this computer".to_string())?;
    let t = String::from_utf8_lossy(&out.stdout);
    Ok(t.lines().filter_map(|l| { let l = l.strip_prefix("device for ")?; let (n, u) = l.split_once(": ")?; let c = if u.starts_with("usb:") { "usb" } else if u.starts_with("ipp") || u.starts_with("socket") || u.starts_with("lpd") || u.starts_with("http") { "network" } else if u.starts_with("bluetooth") { "bluetooth" } else { "driver" }; Some(Sys { name: n.to_string(), connection: c.to_string() }) }).collect())
}
#[cfg(windows)]
pub fn discover() -> Result<Vec<Sys>, String> {
    // Windows print spooler through a fixed PowerShell command (no user input is placed in it).
    let out = Command::new("powershell").args(["-NoProfile", "-NonInteractive", "-Command", "Get-Printer | Select-Object Name,PortName | ConvertTo-Json -Compress"]).output().map_err(|e| e.to_string())?;
    let v: serde_json::Value = serde_json::from_slice(&out.stdout).map_err(|_| "Could not read the printer list".to_string())?;
    let arr = if v.is_array() { v.as_array().cloned().unwrap_or_default() } else { vec![v] };
    Ok(arr.iter().filter_map(|p| { let n = p["Name"].as_str()?; let port = p["PortName"].as_str().unwrap_or(""); let c = if port.starts_with("USB") { "usb" } else if port.starts_with("IP_") || port.contains('.') { "network" } else { "driver" }; Some(Sys { name: n.to_string(), connection: c.to_string() }) }).collect())
}

pub enum SendError { /// nothing reached the printer: safe to try again
    NotSent(String), /// some bytes may have reached it: never retried automatically
    Uncertain(String) }

pub fn send_network(host: &str, port: u16, data: &[u8]) -> Result<(), SendError> {
    let ip = crate::net::private_ip(host).ok_or_else(|| SendError::NotSent("Network printers must use an address on this network".into()))?;
    let mut s = TcpStream::connect_timeout(&SocketAddr::new(ip, port), Duration::from_secs(5)).map_err(|e| SendError::NotSent(format!("Cannot reach the printer: {e}")))?;
    s.set_write_timeout(Some(Duration::from_secs(20))).ok();
    s.write_all(data).map_err(|e| SendError::Uncertain(format!("Connection dropped while sending: {e}")))?;
    s.flush().map_err(|e| SendError::Uncertain(e.to_string()))
}
pub fn send_file(path: &str, data: &[u8]) -> Result<(), SendError> { std::fs::write(path, data).map_err(|e| SendError::NotSent(e.to_string())) }

fn temp(data: &[u8], ext: &str) -> Result<std::path::PathBuf, SendError> {
    let p = std::env::temp_dir().join(format!("auzjob-{}.{}", rand::random::<u64>(), ext));
    std::fs::write(&p, data).map_err(|e| SendError::NotSent(e.to_string()))?; Ok(p)
}
#[cfg(not(windows))]
pub fn send_system(name: &str, format: &str, data: &[u8]) -> Result<(), SendError> {
    if !crate::net::printer_name_ok(name) { return Err(SendError::NotSent("Unsafe printer name".into())); }
    let f = temp(data, if format == "pdf" { "pdf" } else { "bin" })?;
    let mut c = Command::new("lp"); c.arg("-d").arg(name); if format == "raw" { c.arg("-o").arg("raw"); } c.arg(&f);
    let r = c.output(); let _ = std::fs::remove_file(&f);
    match r { Ok(o) if o.status.success() => Ok(()), Ok(o) => Err(SendError::NotSent(String::from_utf8_lossy(&o.stderr).trim().to_string())), Err(e) => Err(SendError::NotSent(format!("Cannot run lp: {e}"))) }
}
#[cfg(windows)]
pub fn send_system(name: &str, format: &str, data: &[u8]) -> Result<(), SendError> {
    // Raw bytes go to the spooler through winspool (RAW datatype). The printer name and file path are read from environment
    // variables by a fixed script, never pasted into it. NOT TESTED on real Windows: needs a verification pass.
    if format != "raw" { return Err(SendError::NotSent("PDF printing from the agent is not available on Windows yet; use the browser print".into())); }
    if !crate::net::printer_name_ok(name) { return Err(SendError::NotSent("Unsafe printer name".into())); }
    let f = temp(data, "bin")?;
    let script = r#"Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Raw{[StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]public class DI{public string n;public string o;public string d;}[DllImport("winspool.drv",CharSet=CharSet.Unicode)]public static extern bool OpenPrinter(string p,out IntPtr h,IntPtr d);[DllImport("winspool.drv")]public static extern bool ClosePrinter(IntPtr h);[DllImport("winspool.drv",CharSet=CharSet.Unicode)]public static extern int StartDocPrinter(IntPtr h,int l,[In]DI di);[DllImport("winspool.drv")]public static extern bool EndDocPrinter(IntPtr h);[DllImport("winspool.drv")]public static extern bool StartPagePrinter(IntPtr h);[DllImport("winspool.drv")]public static extern bool EndPagePrinter(IntPtr h);[DllImport("winspool.drv")]public static extern bool WritePrinter(IntPtr h,byte[] b,int c,out int w);}'
$b=[IO.File]::ReadAllBytes($env:AUZ_FILE);$h=[IntPtr]::Zero;if(-not [Raw]::OpenPrinter($env:AUZ_PRINTER,[ref]$h,[IntPtr]::Zero)){exit 2}
$di=New-Object Raw+DI;$di.n='AUZslab';$di.d='RAW';[void][Raw]::StartDocPrinter($h,1,$di);[void][Raw]::StartPagePrinter($h);$w=0;$ok=[Raw]::WritePrinter($h,$b,$b.Length,[ref]$w);[void][Raw]::EndPagePrinter($h);[void][Raw]::EndDocPrinter($h);[void][Raw]::ClosePrinter($h);if(-not $ok){exit 3}"#;
    let r = Command::new("powershell").args(["-NoProfile", "-NonInteractive", "-Command", script]).env("AUZ_PRINTER", name).env("AUZ_FILE", &f).output();
    let _ = std::fs::remove_file(&f);
    match r { Ok(o) if o.status.success() => Ok(()), Ok(o) => Err(SendError::NotSent(format!("Printer refused the job (code {:?})", o.status.code()))), Err(e) => Err(SendError::NotSent(e.to_string())) }
}
