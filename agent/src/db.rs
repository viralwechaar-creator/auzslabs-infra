//! Local persistence: pairing, manual devices, the print queue and an audit log (SQLite, one file per workstation).
use rusqlite::{params, Connection, OptionalExtension};
use std::path::Path;

pub struct Db(pub Connection);

pub fn now() -> i64 { std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0) }

impl Db {
    pub fn open(path: &Path) -> rusqlite::Result<Db> {
        let c = Connection::open(path)?;
        c.execute_batch(
            "pragma journal_mode=wal; pragma busy_timeout=3000;
             create table if not exists pairings(id integer primary key, token_hash text unique not null, origin text not null, created integer not null, revoked integer not null default 0);
             create table if not exists devices(id text primary key, kind text not null, name text not null, host text, port integer, path text, created integer not null);
             create table if not exists jobs(id integer primary key, idem_key text unique not null, device_id text not null, format text not null, data blob not null,
                state text not null, error text, attempts integer not null default 0, sent integer not null default 0, created integer not null, updated integer not null);
             create table if not exists audit(id integer primary key, at integer not null, origin text, action text not null, detail text);",
        )?;
        Ok(Db(c))
    }
    pub fn audit(&self, origin: &str, action: &str, detail: &str) { let _ = self.0.execute("insert into audit(at,origin,action,detail) values(?,?,?,?)", params![now(), origin, action, detail]); }
    pub fn add_pairing(&self, hash: &str, origin: &str) -> rusqlite::Result<()> { self.0.execute("insert into pairings(token_hash,origin,created) values(?,?,?)", params![hash, origin, now()]).map(|_| ()) }
    pub fn pairing_origin(&self, hash: &str) -> Option<String> { self.0.query_row("select origin from pairings where token_hash=? and revoked=0", params![hash], |r| r.get(0)).optional().ok().flatten() }
    pub fn revoke_all(&self) { let _ = self.0.execute("update pairings set revoked=1", []); }
    pub fn paired(&self) -> bool { self.0.query_row("select count(*) from pairings where revoked=0", [], |r| r.get::<_, i64>(0)).unwrap_or(0) > 0 }
    pub fn add_device(&self, id: &str, kind: &str, name: &str, host: Option<&str>, port: Option<i64>, path: Option<&str>) -> rusqlite::Result<()> {
        self.0.execute("insert or replace into devices(id,kind,name,host,port,path,created) values(?,?,?,?,?,?,?)", params![id, kind, name, host, port, path, now()]).map(|_| ())
    }
    pub fn remove_device(&self, id: &str) -> usize { self.0.execute("delete from devices where id=?", params![id]).unwrap_or(0) }
    pub fn devices(&self) -> Vec<(String, String, String, Option<String>, Option<i64>, Option<String>)> {
        let mut s = self.0.prepare("select id,kind,name,host,port,path from devices order by name").unwrap();
        s.query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?, r.get(5)?))).unwrap().filter_map(|x| x.ok()).collect()
    }
    pub fn device(&self, id: &str) -> Option<(String, String, String, Option<String>, Option<i64>, Option<String>)> { self.devices().into_iter().find(|d| d.0 == id) }
    /// The same idempotency key never makes a second job: the first job's id is returned with `dup = true`.
    pub fn enqueue(&self, key: &str, device: &str, format: &str, data: &[u8]) -> rusqlite::Result<(i64, bool)> {
        if let Some(id) = self.0.query_row("select id from jobs where idem_key=?", params![key], |r| r.get::<_, i64>(0)).optional()? { return Ok((id, true)); }
        self.0.execute("insert into jobs(idem_key,device_id,format,data,state,created,updated) values(?,?,?,?,'queued',?,?)", params![key, device, format, data, now(), now()])?;
        Ok((self.0.last_insert_rowid(), false))
    }
    pub fn job(&self, id: i64) -> Option<serde_json::Value> {
        self.0.query_row("select id,idem_key,device_id,format,state,error,attempts,sent,created,updated from jobs where id=?", params![id], |r| Ok(serde_json::json!({
            "id": r.get::<_, i64>(0)?, "idemKey": r.get::<_, String>(1)?, "deviceId": r.get::<_, String>(2)?, "format": r.get::<_, String>(3)?, "state": r.get::<_, String>(4)?,
            "error": r.get::<_, Option<String>>(5)?, "attempts": r.get::<_, i64>(6)?, "bytesSent": r.get::<_, i64>(7)? != 0, "created": r.get::<_, i64>(8)?, "updated": r.get::<_, i64>(9)? }))).optional().ok().flatten()
    }
    pub fn jobs(&self, limit: i64) -> Vec<serde_json::Value> {
        let ids: Vec<i64> = self.0.prepare("select id from jobs order by id desc limit ?").unwrap().query_map(params![limit], |r| r.get(0)).unwrap().filter_map(|x| x.ok()).collect();
        ids.into_iter().filter_map(|i| self.job(i)).collect()
    }
    pub fn next_queued(&self) -> Option<(i64, String, String, Vec<u8>)> {
        self.0.query_row("select id,device_id,format,data from jobs where state='queued' order by id limit 1", [], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?))).optional().ok().flatten()
    }
    pub fn set_job(&self, id: i64, state: &str, error: Option<&str>, sent: bool) { let _ = self.0.execute("update jobs set state=?, error=?, attempts=attempts+1, sent=sent|?, updated=? where id=? and state not in ('cancelled')", params![state, error, sent as i64, now(), id]); }
    pub fn cancel(&self, id: i64) -> bool { self.0.execute("update jobs set state='cancelled', updated=? where id=? and state in ('queued','failed')", params![now(), id]).unwrap_or(0) > 0 }
    /// A failed job is only re-queued by an explicit retry, and a job whose bytes may already have reached the printer needs `force`.
    pub fn retry(&self, id: i64, force: bool) -> Result<(), &'static str> {
        let (state, sent): (String, i64) = self.0.query_row("select state,sent from jobs where id=?", params![id], |r| Ok((r.get(0)?, r.get(1)?))).map_err(|_| "not found")?;
        if state != "failed" { return Err("only a failed job can be retried"); }
        if sent != 0 && !force { return Err("part of this job may already have printed; retry only if you checked the printer"); }
        let _ = self.0.execute("update jobs set state='queued', error=null, updated=? where id=?", params![now(), id]); Ok(())
    }
    /// After a crash, a job that was being sent is left as failed-uncertain, never silently re-sent.
    pub fn recover(&self) { let _ = self.0.execute("update jobs set state='failed', error='The agent stopped while this was being sent. Check the printer before retrying.', sent=1 where state='sending'", []); }
}
