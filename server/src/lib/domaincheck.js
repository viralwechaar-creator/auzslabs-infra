import dns from 'node:dns';
import tls from 'node:tls';

// Is a store's own domain really connected? DNS must lead to the store (a CNAME to <slug>.<base> or the server's IP) and HTTPS must answer with a
// valid certificate for that exact name. Resolvers are injectable so this can be tested without a network.
const defaultDeps = () => {
  const r = new dns.promises.Resolver({ timeout: 2500, tries: 1 });
  return {
    cname: (h) => r.resolveCname(h), a: (h) => r.resolve4(h),
    probe: (host) => new Promise((resolve) => {
      const done = (v) => { try { s.destroy(); } catch {} resolve(v); };
      const s = tls.connect({ host, port: 443, servername: host, rejectUnauthorized: true, timeout: 5000 }, () => {
        const c = s.getPeerCertificate(); done({ ok: true, expires: c && c.valid_to ? new Date(c.valid_to).toISOString() : null });
      });
      s.on('error', (e) => done({ ok: false, code: e.code || 'ERROR' })); s.on('timeout', () => done({ ok: false, code: 'TIMEOUT' }));
    }),
  };
};

export async function checkDomain(host, { slug, base, ip }, deps = defaultDeps()) {
  host = String(host || '').toLowerCase();
  const want = `${slug}.${base}`; const out = { dns: 'missing', targets: [], ssl: 'pending', expires: null, at: new Date().toISOString() };
  let cnames = [], ips = [];
  try { cnames = (await deps.cname(host)).map((x) => String(x).toLowerCase().replace(/\.$/, '')); } catch (e) { /* no CNAME is normal for a bare domain */ }
  try { ips = await deps.a(host); } catch (e) { /* none */ }
  out.targets = [...cnames, ...ips];
  if (cnames.includes(want) || (ip && ips.includes(ip))) out.dns = 'ok';
  else if (cnames.length || ips.length) out.dns = ips.length && !cnames.length && !ip ? 'unknown' : 'elsewhere';
  if (out.dns === 'ok' || out.dns === 'unknown') {
    const p = await deps.probe(host);
    if (p.ok) { out.ssl = 'active'; out.expires = p.expires; } else out.ssl = p.code && /CERT|SELF_SIGNED|EXPIRED|UNABLE_TO/.test(p.code) ? 'error' : 'pending';
  }
  return out;
}
